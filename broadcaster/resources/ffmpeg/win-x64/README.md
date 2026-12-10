# Bundled Windows FFmpeg runtime

Release builds copy this directory to the installed app's `resources/ffmpeg/`
directory. `electron/main.cjs` then runs `bin/ffmpeg.exe` directly, so the
Windows user does not need a system FFmpeg installation.

The `bin/` directory is deliberately ignored by Git because the runtime DLLs
are large. It must contain `ffmpeg.exe` and its DLL dependencies before
running `npm run dist:win`.

The current runtime was obtained from the x64 GPL shared archive at:

`https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl-shared.zip`

`ffmpeg.exe` SHA-256:

`df0a5c229b56d2c68bbdb3aaa7cf1e35b560c19d38f5107beda39d1f80a04472`

The H.264 `libx264` encoder used by this app requires a GPL-enabled FFmpeg
build. Keep `FFMPEG-GPL-LICENSE.txt` in all distributed releases.
