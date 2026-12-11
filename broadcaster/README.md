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

## Build a self-contained Windows installer

The Windows installer includes Electron, FFmpeg, and all FFmpeg DLLs. A person
using the installer does **not** need to install Node.js, npm, FFmpeg, or the
Django server.

The current release target is 64-bit Windows 10 or later. Build it on Windows,
or on Linux with Wine/Docker available:

```bash
cd broadcaster
npm install
npm run dist:win
```

The first Windows build downloads the Windows Electron runtime (about 159 MB). The build script downloads it before Electron Builder starts, prints progress, resumes an interrupted download, and verifies the official Electron SHA-256 checksum. It has no overall download timeout. Keep the terminal open; subsequent builds use the verified local cache. The build script also uses a project-specific temporary directory and clears only stale download locks left by an interrupted build.

The installer is written to `release/Video Broadcaster Setup 0.0.0.exe`.
Copy that one file to the Windows computer, run it, install the app, and open
**Video Broadcaster** from the Start menu. The target computer only needs an
internet connection for its YouTube stream.

### Windows security warning

The generated installer is not code-signed. Windows SmartScreen can therefore
show an "unrecognized app" warning, especially for a new release. This is
separate from the app itself: it is Windows warning that it cannot verify a
publisher or establish download reputation. To distribute without that warning,
sign the installer and the packaged executable with an Authenticode code-signing
certificate (and timestamp it) during the release build. Electron Builder will
use a certificate configured in its documented Windows signing environment
variables. Signing improves trust immediately; SmartScreen reputation still
builds over time.

`resources/ffmpeg/win-x64/` contains the bundled Windows FFmpeg runtime. It is
deliberately excluded from Git because it is large, but it must be present when
creating a release. The included `FFMPEG-GPL-LICENSE.txt` is installed with the
app; retain it when distributing the installer.
