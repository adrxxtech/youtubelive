import tempfile
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings


class StreamApiTests(TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        Path(self.directory.name, 'video.mp4').touch()
        self.user = get_user_model().objects.create_user('streamer', password='safe-password-123')

    def _login(self):
        self.client.force_login(self.user)

    def test_login_and_current_user(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'streamer', 'password': 'safe-password-123',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user']['username'], 'streamer')
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 200)

    def test_invalid_login_is_rejected(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'streamer', 'password': 'wrong-password',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 401)

    def test_streams_require_login(self):
        response = self.client.post('/api/streams/', {
            'source': 'video.mp4', 'stream_key': 'abc-123',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 401)

    @patch('api.views.registry.estimated_upload', return_value={
        'estimated_stream_upload_bps': 4_628_000,
        'estimated_stream_upload_bytes': 1024,
    })
    @patch('api.views.network_monitor.sample', return_value={
        'available': True, 'download_bps': 1200, 'upload_bps': 2300,
        'session_download_bytes': 12, 'session_upload_bytes': 23,
    })
    def test_reports_network_usage(self, sample, estimated_upload):
        self._login()
        response = self.client.get('/api/system/network/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['upload_bps'], 2300)
        self.assertEqual(response.json()['estimated_stream_upload_bps'], 4_628_000)

    @patch('api.views.registry.list', return_value={
        'streams': [{'id': 'stream-1', 'source': '/media/video.mp4', 'status': 'running', 'pid': 1}],
        'total': 1, 'running': 1,
    })
    def test_lists_running_streams(self, stream_list):
        self._login()
        response = self.client.get('/api/streams/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['running'], 1)
        self.assertEqual(response.json()['streams'][0]['status'], 'running')
        stream_list.assert_called_once()

    @override_settings(FFMPEG_BINARY='definitely-not-ffmpeg')
    def test_requires_ffmpeg(self):
        self._login()
        with override_settings(MEDIA_ROOT=self.directory.name):
            response = self.client.post('/api/streams/', {
                'source': 'video.mp4', 'stream_key': 'abc-123',
            }, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('FFmpeg', response.json()['error'])

    def test_rejects_paths_outside_media_root(self):
        self._login()
        with override_settings(MEDIA_ROOT=self.directory.name):
            response = self.client.post('/api/streams/', {
                'source': '../secret.mp4', 'stream_key': 'abc-123',
            }, content_type='application/json')
        self.assertEqual(response.status_code, 400)

    @patch('api.views.registry.start', return_value='stream-1')
    @patch('api.views.registry.details', return_value={
        'id': 'stream-1', 'source': '/media/video.mp4', 'status': 'running', 'pid': 1,
    })
    def test_starts_stream(self, details, start):
        self._login()
        with override_settings(MEDIA_ROOT=self.directory.name):
            response = self.client.post('/api/streams/', {
                'source': 'video.mp4', 'stream_key': 'abc-123', 'loop': False,
            }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['id'], 'stream-1')
        start.assert_called_once()

    @patch('api.views.registry.details', side_effect=[
        {'id': 'stream-1', 'source': '/media/video.mp4', 'status': 'running', 'pid': 1, 'targets': 2},
    ])
    @patch('api.views.registry.start_fanout', return_value='stream-1')
    def test_groups_same_source_into_one_encoder(self, start_fanout, details):
        self._login()
        with override_settings(MEDIA_ROOT=self.directory.name):
            response = self.client.post('/api/streams/bulk/', {
                'streams': [
                    {'source': 'video.mp4', 'stream_key': 'channel-one', 'loop': True},
                    {'source': 'video.mp4', 'stream_key': 'channel-two', 'loop': True},
                ],
            }, content_type='application/json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['requested_streams'], 2)
        self.assertEqual(response.json()['streams'][0]['targets'], 2)
        start_fanout.assert_called_once()

    @patch('api.views.registry.start')
    def test_bulk_request_validates_all_streams_before_starting(self, start):
        self._login()
        with override_settings(MEDIA_ROOT=self.directory.name):
            response = self.client.post('/api/streams/bulk/', {
                'streams': [
                    {'source': 'video.mp4', 'stream_key': 'channel-one'},
                    {'source': '../secret.mp4', 'stream_key': 'channel-two'},
                ],
            }, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        start.assert_not_called()
