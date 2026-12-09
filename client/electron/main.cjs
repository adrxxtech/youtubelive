const { app, BrowserWindow, ipcMain } = require('electron')
const http = require('node:http')
const path = require('node:path')
const { spawn } = require('node:child_process')
const fs = require('node:fs')

const isDevelopment = !app.isPackaged
const projectRoot = path.resolve(__dirname, '..', '..')
const serverRoot = isDevelopment
  ? path.join(projectRoot, 'server')
  : path.join(process.resourcesPath, 'server')
let backend
let sessionCookie = ''

function pythonExecutable() {
  if (process.env.PYTHON_EXECUTABLE) return process.env.PYTHON_EXECUTABLE
  const localPython = process.platform === 'win32'
    ? path.join(projectRoot, 'venv', 'Scripts', 'python.exe')
    : path.join(projectRoot, 'venv', 'bin', 'python')
  return fs.existsSync(localPython) ? localPython : (process.platform === 'win32' ? 'python' : 'python3')
}

function backendProgram() {
  return isDevelopment
    ? { executable: pythonExecutable(), prefix: ['manage.py'], cwd: serverRoot }
    : { executable: path.join(process.resourcesPath, 'backend', 'livecontrol-backend.exe'), prefix: [], cwd: process.resourcesPath }
}

function backendEnvironment() {
  return {
    ...process.env,
    PYTHONUNBUFFERED: '1',
    LIVECONTROL_DATA_DIR: app.getPath('userData'),
    FFMPEG_BINARY: isDevelopment ? (process.env.FFMPEG_BINARY || 'ffmpeg') : path.join(process.resourcesPath, 'ffmpeg', 'ffmpeg.exe'),
  }
}

function runBackend(argumentsList, waitForExit = false) {
  const program = backendProgram()
  const child = spawn(program.executable, [...program.prefix, ...argumentsList], {
    cwd: program.cwd,
    env: backendEnvironment(),
    stdio: 'pipe',
    windowsHide: true,
  })
  child.stderr.on('data', (output) => console.error(`[Backend] ${output}`))
  child.on('error', (error) => console.error('Unable to start local backend:', error))
  if (!waitForExit) return child
  return new Promise((resolve) => child.on('close', (code) => resolve(code)))
}

async function startBackend() {
  if (!isDevelopment && !fs.existsSync(backendProgram().executable)) {
    throw new Error('The packaged backend executable is missing.')
  }
  await runBackend(['migrate', '--noinput'], true)
  backend = runBackend(['runserver', '127.0.0.1:8000', '--noreload'])
}

function apiRequest(_event, apiPath, method = 'GET', body) {
  return new Promise((resolve, reject) => {
    if (typeof apiPath !== 'string' || !apiPath.startsWith('/api/')) {
      reject(new Error('Only local API requests are allowed.'))
      return
    }
    const payload = body === undefined ? undefined : JSON.stringify(body)
    const request = http.request({
      hostname: '127.0.0.1', port: 8000, path: apiPath, method,
      headers: {
        ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...(sessionCookie ? { Cookie: sessionCookie } : {}),
      },
      timeout: 15_000,
    }, (response) => {
      const cookies = response.headers['set-cookie']
      if (cookies && cookies.length) sessionCookie = cookies[0].split(';', 1)[0]
      let responseBody = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { responseBody += chunk })
      response.on('end', () => {
        let data = {}
        try { data = responseBody ? JSON.parse(responseBody) : {} } catch { data = { error: 'Invalid API response.' } }
        resolve({ status: response.statusCode || 500, data })
      })
    })
    request.on('timeout', () => request.destroy(new Error('Local streaming service did not respond.')))
    request.on('error', reject)
    if (payload) request.write(payload)
    request.end()
  })
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  })
  if (isDevelopment) window.loadURL('http://127.0.0.1:5173')
  else window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

app.whenReady().then(async () => {
  try { await startBackend() } catch (error) { console.error(error) }
  ipcMain.handle('api:request', apiRequest)
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('before-quit', () => { if (backend && !backend.killed) backend.kill() })
