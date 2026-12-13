const { app, BrowserWindow, dialog, ipcMain,Menu } = require('electron')
const { spawn } = require('node:child_process')
const { existsSync, statSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const YOUTUBE_RTMP_URL = 'rtmp://a.rtmp.youtube.com/live2'
const ENCODING_PROFILES = {
  economy: {
    preset: 'ultrafast',
    videoBitrate: '2500k',
    maxRate: '2500k',
    bufferSize: '5000k',
    audioBitrate: '96k',
  },
  balanced: {
    preset: 'veryfast',
    videoBitrate: '4500k',
    maxRate: '4500k',
    bufferSize: '9000k',
    audioBitrate: '128k',
  },
  quality: {
    preset: 'faster',
    videoBitrate: '6000k',
    maxRate: '6000k',
    bufferSize: '12000k',
    audioBitrate: '160k',
  },
}

function ffmpegExecutable() {
  if (app.isPackaged && process.platform === 'win32') {
    return path.join(process.resourcesPath, 'ffmpeg', 'bin', 'ffmpeg.exe')
  }
  return process.env.FFMPEG_PATH || 'ffmpeg'
}

let broadcast = {
  process: null,
  source: null,
  startedAt: null,
  status: 'idle',
  message: 'Ready to start a broadcast.',
  stopRequested: false,
}

function broadcastDetails() {
  return {
    status: broadcast.status,
    source: broadcast.source,
    startedAt: broadcast.startedAt,
    message: broadcast.message,
  }
}

function sendBroadcastStatus() {
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send('broadcast-status', broadcastDetails())
  }
}

function isBroadcastActive() {
  return broadcast.process !== null
}

function validateBroadcastOptions(options) {
  if (!options || typeof options !== 'object') {
    throw new Error('Broadcast settings are required.')
  }

  const source = typeof options.source === 'string' ? options.source.trim() : ''
  const requestedKeys = Array.isArray(options.streamKeys) ? options.streamKeys : [options.streamKey]
  const streamKeys = [...new Set(requestedKeys
    .filter((key) => typeof key === 'string')
    .map((key) => key.trim())
    .filter(Boolean))]
  const loop = options.loop !== false
  const encodingProfile = typeof options.encodingProfile === 'string' ? options.encodingProfile : 'balanced'

  if (!source || !existsSync(source) || !statSync(source).isFile()) {
    throw new Error('Select an existing video file before starting the broadcast.')
  }
  if (!streamKeys.length) {
    throw new Error('Enter at least one YouTube stream key before starting the broadcast.')
  }
  if (streamKeys.length > 10) {
    throw new Error('A maximum of 10 YouTube channels can be streamed to at once.')
  }
  if (streamKeys.some((streamKey) => /[\s/|\[\]:=]/.test(streamKey))) {
    throw new Error('One or more stream keys have an invalid format.')
  }
  if (!ENCODING_PROFILES[encodingProfile]) {
    throw new Error('Select a valid encoding profile.')
  }

  return { source, streamKeys, loop, encodingProfile }
}

function lastFfmpegError(output, streamKeys) {
  const lastLine = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .at(-1)

  if (!lastLine) return ''
  return streamKeys.reduce((message, streamKey) => message.replaceAll(streamKey, '[redacted]'), lastLine).slice(0, 300)
}

function startBroadcast(options) {
  if (isBroadcastActive()) {
    throw new Error('A broadcast is already running. Stop it before starting another one.')
  }

  const { source, streamKeys, loop, encodingProfile } = validateBroadcastOptions(options)
  const profile = ENCODING_PROFILES[encodingProfile]
  const command = ['-hide_banner', '-nostdin', '-re']

  if (loop) command.push('-stream_loop', '-1')

  const destinations = streamKeys.map((streamKey) => `${YOUTUBE_RTMP_URL}/${streamKey}`)

  command.push(
    '-i', source,
    '-map', '0:v:0?',
    '-map', '0:a:0?',
    '-c:v', 'libx264',
    '-preset', profile.preset,
    '-pix_fmt', 'yuv420p',
    '-g', '60',
    '-b:v', profile.videoBitrate,
    '-maxrate', profile.maxRate,
    '-bufsize', profile.bufferSize,
    '-c:a', 'aac',
    '-b:a', profile.audioBitrate,
    '-ar', '44100',
    '-f', streamKeys.length > 1 ? 'tee' : 'flv',
    streamKeys.length > 1
      ? destinations.map((destination) => `[f=flv]${destination}`).join('|')
      : destinations[0],
  )

  broadcast = {
    process: null,
    source,
    startedAt: new Date().toISOString(),
    status: 'starting',
    message: `Starting FFmpeg for ${streamKeys.length} channel${streamKeys.length === 1 ? '' : 's'}…`,
    stopRequested: false,
  }
  sendBroadcastStatus()

  let ffmpegOutput = ''
  let ffmpeg
  try {
    ffmpeg = spawn(ffmpegExecutable(), command, {
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true,
    })
  } catch (error) {
    broadcast.status = 'error'
    broadcast.message = `Could not start FFmpeg: ${error.message}`
    sendBroadcastStatus()
    throw new Error(broadcast.message)
  }

  broadcast.process = ffmpeg
  ffmpeg.stderr.on('data', (chunk) => {
    // Keep a short diagnostic for errors without logging a stream key.
    ffmpegOutput = `${ffmpegOutput}${chunk}`.slice(-4_000)
  })
  ffmpeg.once('spawn', () => {
    if (broadcast.process !== ffmpeg) return
    broadcast.status = 'live'
    broadcast.message = 'Broadcast is live. Check YouTube Studio for stream health.'
    sendBroadcastStatus()
  })
  ffmpeg.once('error', (error) => {
    if (broadcast.process !== ffmpeg) return
    broadcast.process = null
    broadcast.status = 'error'
    broadcast.message = error.code === 'ENOENT'
      ? 'FFmpeg is not installed or is not on PATH.'
      : `Could not start FFmpeg: ${error.message}`
    sendBroadcastStatus()
  })
  ffmpeg.once('exit', (code, signal) => {
    if (broadcast.process !== ffmpeg) return

    const wasStopped = broadcast.stopRequested
    broadcast.process = null
    broadcast.status = wasStopped || code === 0 ? 'stopped' : 'error'

    if (wasStopped || code === 0) {
      broadcast.message = 'Broadcast stopped.'
    } else {
      const diagnostic = lastFfmpegError(ffmpegOutput, streamKeys)
      broadcast.message = diagnostic
        ? `FFmpeg exited (${code ?? signal}): ${diagnostic}`
        : `FFmpeg exited unexpectedly (${code ?? signal}).`
    }
    sendBroadcastStatus()
  })

  return broadcastDetails()
}

function stopBroadcast() {
  if (!broadcast.process) return broadcastDetails()

  broadcast.stopRequested = true
  broadcast.status = 'stopping'
  broadcast.message = 'Stopping FFmpeg…'
  sendBroadcastStatus()

  try {
    broadcast.process.kill('SIGTERM')
  } catch (error) {
    broadcast.process = null
    broadcast.status = 'error'
    broadcast.message = `Could not stop FFmpeg: ${error.message}`
    sendBroadcastStatus()
    throw new Error(broadcast.message)
  }

  return broadcastDetails()
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  } else {
    win.loadURL('http://localhost:5173')
  }
  Menu.setApplicationMenu(null)
  win.removeMenu()
}

ipcMain.handle('get-system-info', () => ({
  platform: os.platform(),
  architecture: os.arch(),
  cpu: os.cpus()[0]?.model ?? 'Unknown',
  totalMemory: os.totalmem(),
  freeMemory: os.freemem(),
}))

ipcMain.handle('select-video', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Videos', extensions: ['mp4', 'mkv', 'mov', 'avi', 'webm'] }],
  })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('broadcast:start', (_event, options) => startBroadcast(options))
ipcMain.handle('broadcast:stop', () => stopBroadcast())
ipcMain.handle('broadcast:status', () => broadcastDetails())

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => {
  if (broadcast.process) {
    broadcast.stopRequested = true
    broadcast.process.kill('SIGTERM')
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
