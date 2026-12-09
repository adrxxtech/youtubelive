# YouTube FFmpeg streaming API

The Django API starts FFmpeg to stream a media file to YouTube RTMP.

## Setup

1. Install FFmpeg and ensure `ffmpeg` is on the server's `PATH`.
2. Place video files in `server/media/` (create the directory if needed).
3. Run the API:

   ```bash
   cd server
   python manage.py runserver
   ```

## Endpoints

### Authentication

Create an account once using Django, then sign in from the frontend or API:

```bash
cd server
python manage.py createsuperuser
```

`POST /api/auth/login/` accepts `{"username":"...","password":"..."}` and
creates a session. `GET /api/auth/me/` returns the signed-in user and
`POST /api/auth/logout/` signs out. All stream endpoints require that session.

For local frontend development, run the Django API on port 8000 and then:

```bash
cd client
npm run dev
```

The Vite development server proxies `/api` to Django, so login and stream
requests share the session automatically.

Start a stream. `source` is a path relative to `server/media/`; do not send an
absolute server path. Retrieve the YouTube stream key from YouTube Studio and
send it only over HTTPS.

```bash
curl -X POST http://127.0.0.1:8000/api/streams/ \
  -H 'Content-Type: application/json' \
  -d '{"source":"video.mp4","stream_key":"p50p-0grv-rhsy-kp03-e8zu","loop":true}'
```

The response has an `id`. Query or stop the process with:

```bash
curl http://127.0.0.1:8000/api/streams/STREAM_ID/
curl -X DELETE http://127.0.0.1:8000/api/streams/STREAM_ID/
```

`GET /api/streams/` returns all streams started by the current server process,
including `total` and `running` counts for the dashboard.

`GET /api/system/network/` returns live host download/upload speed, host network
bytes since this Django process started, and an estimated stream upload total.
These measurements are for the machine running Django and FFmpeg; on a remote
server they do not represent the browser computer's network connection.

### Start multiple channels at once

Send one item per YouTube channel to `POST /api/streams/bulk/`. Each item starts
an output to its channel. Items with the same `source` and `loop` setting are
combined into one FFmpeg process: the file is decoded and encoded once, then
FFmpeg fans the output out to each channel. Entries with different video files
need separate processes. Every item is validated before any stream is started.

This optimization reduces CPU/GPU and disk work, but does **not** reduce upload
bandwidth: YouTube requires a separate RTMP upload for every channel.

```bash
curl -X POST http://127.0.0.1:8000/api/streams/bulk/ \
  -H 'Content-Type: application/json' \
  -d '{"streams":[
    {"source":"video.mp4","stream_key":"CHANNEL_ONE_KEY","loop":true},
    {"source":"other-video.mp4","stream_key":"CHANNEL_TWO_KEY","loop":true}
  ]}'
```

The response contains a `streams` array with one ID per channel. Stop each
stream using its existing `DELETE /api/streams/STREAM_ID/` endpoint. Each
concurrent stream consumes its own CPU, memory, and network upload bandwidth.

The process registry is in memory, so streams cannot be managed after a server
restart. Before exposing this publicly, add authentication, enforce HTTPS, and
run it as a process manager-managed service.



Yes—your concern is correct, but the key cost is bitrate, not the 2.5 GB file size.

  With the current setup, each channel starts a separate FFmpeg process. For 10 channels, your server:

  - Encodes the video 10 times → very high CPU/GPU use.
  - Uploads one RTMP stream per channel → bandwidth is still multiplied by 10.

  At the current configured bitrate, each stream is roughly 4.6 Mbps (4.5 Mbps video + 128 kbps audio). Ten channels need about 46 Mbps sustained upload,
  plus overhead—roughly 21 GB of outbound transfer per hour.

  Better options:

  1. Encode once, fan out locally
     FFmpeg can encode one time and use its tee output to send the resulting stream to all 10 YouTube RTMP keys. This dramatically lowers CPU usage, but
     does not lower your upload requirement: YouTube still needs 10 separate copies.

  2. Pre-encode the video once
     Convert the file beforehand to YouTube-compatible H.264/AAC. Each channel then uses -c copy rather than re-encoding. This saves the most server CPU,
     but still needs 10× network upload.

  3. Use a cloud relay/restream server
     Upload one stream from your machine to a cloud server, then let that server fan out to the YouTube channels. Your local upload becomes one stream;

  4. Run the video in the cloud
     Store the 2.5 GB video on cloud storage or on a cloud VM and run the streams there. This removes the upload load from your local machine entirely.


  For your case, I’d recommend: pre-encode once, then run one FFmpeg encoder with multiple outputs—or move the fan-out to a cloud VM if local bandwidth is
  the bottleneck.

  npm run desktop:build   
