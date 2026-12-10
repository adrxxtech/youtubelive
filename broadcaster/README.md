# Video Broadcaster

An Electron desktop app that runs FFmpeg locally to send a selected video to
YouTube Live. It does not call the Django API or require the `server/` project
to be running.

## Requirements

- Node.js and npm
- FFmpeg available on `PATH`
- A YouTube stream key from YouTube Studio

On Arch Linux, install FFmpeg with:

```bash
sudo pacman -S ffmpeg
```

## Run

```bash
cd broadcaster
npm install
npm run dev
```

Use the Electron desktop window that opens. Do not use the Vite URL in a
regular browser: browser windows cannot access the Electron IPC bridge.

## Broadcast

1. Choose a local video file.
2. Paste the YouTube stream key.
3. Leave **Loop video continuously** enabled to repeat the video, if wanted.
4. Click **Start broadcast** and confirm stream health in YouTube Studio.
5. Click **Stop broadcast** before closing the app.

The stream key is sent directly to the local FFmpeg process. It is not saved,
shown in app status, or sent to the Django server.

The app uses H.264 video, AAC audio, a 4.5 Mbps video bitrate, and the YouTube
RTMP endpoint. FFmpeg must remain running for the stream to stay live.
