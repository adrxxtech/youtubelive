"""HTTP API for a single FFmpeg process per live stream."""

import json
import os
import shutil
import subprocess
import threading
import time
import uuid
from functools import wraps
from pathlib import Path

from django.contrib.auth import authenticate, login, logout
from django.conf import settings
from django.http import HttpResponseNotAllowed, JsonResponse
from django.views.decorators.csrf import csrf_exempt


STREAM_OUTPUT_BITS_PER_SECOND = 4_628_000  # 4500k video + 128k audio.


class NetworkMonitor:
    """Samples Linux network counters without an additional dependency."""

    def __init__(self):
        self._lock = threading.Lock()
        self._last = None
        self._baseline = None

    @staticmethod
    def _read_bytes():
        try:
            with open('/proc/net/dev', encoding='utf-8') as network_file:
                rows = network_file.readlines()[2:]
        except OSError:
            return None
        received = sent = 0
        for row in rows:
            interface, values = row.split(':', 1)
            if interface.strip() == 'lo':
                continue
            counters = values.split()
            if len(counters) >= 9:
                received += int(counters[0])
                sent += int(counters[8])
        return received, sent

    def sample(self):
        counters = self._read_bytes()
        if counters is None:
            return {'available': False, 'download_bps': 0, 'upload_bps': 0,
                    'session_download_bytes': 0, 'session_upload_bytes': 0}
        now = time.monotonic()
        with self._lock:
            if self._baseline is None:
                self._baseline = counters
            download_bps = upload_bps = 0
            if self._last is not None:
                last_time, last_received, last_sent = self._last
                elapsed = now - last_time
                if elapsed > 0:
                    download_bps = max(0, (counters[0] - last_received) / elapsed)
                    upload_bps = max(0, (counters[1] - last_sent) / elapsed)
            self._last = (now, *counters)
            return {
                'available': True,
                'download_bps': round(download_bps),
                'upload_bps': round(upload_bps),
                'session_download_bytes': max(0, counters[0] - self._baseline[0]),
                'session_upload_bytes': max(0, counters[1] - self._baseline[1]),
            }


class StreamRegistry:
    """In-memory process registry. It is deliberately not shared between hosts."""

    def __init__(self):
        self._streams = {}
        self._lock = threading.RLock()

    def start(self, source, stream_key, loop=True):
        return self.start_fanout(source, [stream_key], loop)

    def start_fanout(self, source, stream_keys, loop=True):
        """Encode a source once and send its output to one or more channels."""
        ffmpeg = shutil.which(settings.FFMPEG_BINARY)
        if not ffmpeg:
            raise RuntimeError('FFmpeg is not installed or is not on PATH.')

        if not stream_keys:
            raise ValueError('At least one stream key is required.')
        base_url = settings.YOUTUBE_RTMP_URL.rstrip('/')
        destinations = [f'{base_url}/{stream_key}' for stream_key in stream_keys]
        command = [ffmpeg, '-hide_banner', '-nostdin', '-re']
        if loop:
            command.extend(['-stream_loop', '-1'])
        command.extend([
            '-i', str(source), '-c:v', 'libx264', '-preset', 'veryfast',
            '-pix_fmt', 'yuv420p', '-g', '60', '-b:v', '4500k',
            '-maxrate', '4500k', '-bufsize', '9000k', '-c:a', 'aac',
            '-b:a', '128k', '-ar', '44100',
        ])
        if len(destinations) == 1:
            command.extend(['-f', 'flv', destinations[0]])
        else:
            # The tee muxer reuses the one encoded video/audio output. Each
            # destination still has its own RTMP upload to YouTube.
            tee_destinations = '|'.join(
                f'[f=flv:onfail=ignore]{destination}' for destination in destinations
            )
            command.extend(['-map', '0:v?', '-map', '0:a?', '-f', 'tee', tee_destinations])
        # Argument-list Popen avoids shell injection. No stream key is retained.
        process = subprocess.Popen(
            command, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL, start_new_session=True,
        )
        stream_id = str(uuid.uuid4())
        with self._lock:
            self._streams[stream_id] = {
                'process': process, 'source': str(source), 'targets': len(destinations),
                'started_at': time.monotonic(),
            }
        return stream_id

    def details(self, stream_id):
        with self._lock:
            stream = self._streams.get(stream_id)
            if not stream:
                return None
            process = stream['process']
            return {
                'id': stream_id,
                'source': stream['source'],
                'status': 'running' if process.poll() is None else 'stopped',
                'pid': process.pid,
                'targets': stream['targets'],
            }

    def list(self):
        """Return stream status without exposing destination stream keys."""
        with self._lock:
            streams = []
            for stream_id, stream in self._streams.items():
                process = stream['process']
                streams.append({
                    'id': stream_id,
                    'source': stream['source'],
                    'status': 'running' if process.poll() is None else 'stopped',
                    'pid': process.pid,
                    'targets': stream['targets'],
                })
        running = sum(stream['status'] == 'running' for stream in streams)
        return {'streams': streams, 'total': len(streams), 'running': running}

    def stop(self, stream_id):
        with self._lock:
            stream = self._streams.get(stream_id)
            if not stream:
                return None
            process = stream['process']
            if process.poll() is None:
                os.killpg(process.pid, 15)
            return self.details(stream_id)

    def estimated_upload(self):
        """Estimate bytes emitted by active streams from their configured CBR."""
        now = time.monotonic()
        with self._lock:
            active = [stream for stream in self._streams.values()
                      if stream['process'].poll() is None]
            bits_per_second = sum(STREAM_OUTPUT_BITS_PER_SECOND * stream['targets']
                                  for stream in active)
            bytes_sent = sum(
                STREAM_OUTPUT_BITS_PER_SECOND * stream['targets']
                * (now - stream['started_at']) / 8
                for stream in active
            )
        return {'estimated_stream_upload_bps': bits_per_second,
                'estimated_stream_upload_bytes': round(bytes_sent)}


registry = StreamRegistry()
network_monitor = NetworkMonitor()


def _json_body(request):
    try:
        return json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise ValueError('Request body must be valid JSON.')


def _user_data(user):
    return {'id': user.pk, 'username': user.get_username()}


def _authenticated(view):
    """Return JSON rather than an HTML redirect when a session is missing."""
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Authentication is required.'}, status=401)
        return view(request, *args, **kwargs)
    return wrapped


@csrf_exempt
def login_view(request):
    if request.method != 'POST':
        return HttpResponseNotAllowed(['POST'])
    try:
        data = _json_body(request)
        username = data.get('username') if isinstance(data, dict) else None
        password = data.get('password') if isinstance(data, dict) else None
        if not isinstance(username, str) or not username.strip() or not isinstance(password, str):
            raise ValueError('"username" and "password" are required.')
    except ValueError as exc:
        return JsonResponse({'error': str(exc)}, status=400)
    user = authenticate(request, username=username.strip(), password=password)
    if user is None:
        return JsonResponse({'error': 'Invalid username or password.'}, status=401)
    login(request, user)
    return JsonResponse({'user': _user_data(user)})


@csrf_exempt
def logout_view(request):
    if request.method != 'POST':
        return HttpResponseNotAllowed(['POST'])
    logout(request)
    return JsonResponse({'ok': True})


def current_user(request):
    if request.method != 'GET':
        return HttpResponseNotAllowed(['GET'])
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication is required.'}, status=401)
    return JsonResponse({'user': _user_data(request.user)})


@_authenticated
def network_usage(request):
    if request.method != 'GET':
        return HttpResponseNotAllowed(['GET'])
    data = network_monitor.sample()
    data.update(registry.estimated_upload())
    return JsonResponse(data)


def _validated_source(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError('"source" must be a non-empty path relative to MEDIA_ROOT.')
    root = Path(settings.MEDIA_ROOT).resolve()
    source = (root / value).resolve()
    try:
        source.relative_to(root)
    except ValueError:
        raise ValueError('"source" must remain inside MEDIA_ROOT.')
    if not source.is_file():
        raise ValueError('The source file does not exist.')
    return source


def _validated_stream(data):
    """Validate one stream definition without retaining its stream key."""
    if not isinstance(data, dict):
        raise ValueError('Each stream must be an object.')
    source = _validated_source(data.get('source'))
    stream_key = data.get('stream_key')
    if not isinstance(stream_key, str) or not stream_key.strip():
        raise ValueError('"stream_key" is required.')
    if any(char.isspace() or char in '/|[]:=' for char in stream_key):
        raise ValueError('"stream_key" has an invalid format.')
    loop = data.get('loop', True)
    if not isinstance(loop, bool):
        raise ValueError('"loop" must be a boolean.')
    return source, stream_key.strip(), loop


@csrf_exempt  # Protect this endpoint with authentication before public deployment.
@_authenticated
def streams(request):
    if request.method == 'GET':
        return JsonResponse(registry.list())
    if request.method != 'POST':
        return HttpResponseNotAllowed(['GET', 'POST'])
    try:
        data = _json_body(request)
        source, stream_key, loop = _validated_stream(data)
        stream_id = registry.start(source, stream_key, loop)
    except (ValueError, RuntimeError) as exc:
        return JsonResponse({'error': str(exc)}, status=400)
    return JsonResponse(registry.details(stream_id), status=201)


@csrf_exempt  # Protect this endpoint with authentication before public deployment.
@_authenticated
def bulk_streams(request):
    """Start multiple independent FFmpeg jobs in a single request."""
    if request.method != 'POST':
        return HttpResponseNotAllowed(['POST'])
    try:
        data = _json_body(request)
        definitions = data.get('streams') if isinstance(data, dict) else None
        if not isinstance(definitions, list) or not definitions:
            raise ValueError('"streams" must be a non-empty array.')
        # Validate every item before any channel is started. This avoids a bad
        # later item producing a partially accepted request.
        validated = [_validated_stream(item) for item in definitions]
        stream_keys = [stream_key for _, stream_key, _ in validated]
        if len(stream_keys) != len(set(stream_keys)):
            raise ValueError('Each stream must use a different stream key.')
        groups = {}
        for source, stream_key, loop in validated:
            groups.setdefault((source, loop), []).append(stream_key)
        # Rows that share a source and loop setting use a single FFmpeg
        # encoder/reader. FFmpeg's tee muxer then fans out its encoded bytes.
        stream_ids = [registry.start_fanout(source, keys, loop)
                      for (source, loop), keys in groups.items()]
    except (ValueError, RuntimeError) as exc:
        return JsonResponse({'error': str(exc)}, status=400)
    return JsonResponse(
        {
            'streams': [registry.details(stream_id) for stream_id in stream_ids],
            'requested_streams': len(validated),
        },
        status=201,
    )


@csrf_exempt
@_authenticated
def stream_detail(request, stream_id):
    if request.method == 'GET':
        details = registry.details(stream_id)
        return JsonResponse(details or {'error': 'Stream not found.'}, status=200 if details else 404)
    if request.method == 'DELETE':
        details = registry.stop(stream_id)
        return JsonResponse(details or {'error': 'Stream not found.'}, status=200 if details else 404)
    return HttpResponseNotAllowed(['GET', 'DELETE'])
