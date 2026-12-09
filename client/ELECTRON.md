# LiveControl desktop app

The Electron shell starts the Django/FFmpeg backend on the user's own computer.
Video files remain local and are sent directly to YouTube by FFmpeg.

## Development

From `client/`, run:

```bash
npm run desktop:dev
```

This requires Python, the server requirements, FFmpeg, and the project `venv`
to be available locally. Use `PYTHON_EXECUTABLE` to choose a different Python
executable.

## Windows package

```bash
npm run desktop:build
```

Run this on Windows, after placing `ffmpeg.exe` at
`electron/bin/win/ffmpeg.exe` and installing the desktop backend build tools:

```powershell
pip install -r ../server/requirements-desktop.txt
npm run desktop:build
```

It produces an NSIS installer under `client/dist/` that includes the frozen
Python/Django backend and FFmpeg. The GitHub Actions workflow in
`.github/workflows/windows-installer.yml` performs these steps on a Windows
runner and uploads the installer as an artifact. Review the FFmpeg build's
license and distribute its notices with the installer.
