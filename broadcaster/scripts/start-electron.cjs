const { spawn } = require('node:child_process')
const { existsSync } = require('node:fs')
const path = require('node:path')

const executableName = process.platform === 'win32' ? 'electron.exe' : 'electron'
const localElectron = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', executableName)
const systemElectron = process.env.ELECTRON_SYSTEM_BINARY || '/usr/bin/electron'
const executable = [localElectron, systemElectron].find(existsSync)

if (!executable) {
  console.error('Electron runtime not found. Run "npm install" or set ELECTRON_SYSTEM_BINARY to an Electron executable.')
  process.exit(1)
}

const electron = spawn(executable, ['.'], { stdio: 'inherit' })

electron.on('error', (error) => {
  console.error(`Unable to start Electron: ${error.message}`)
  process.exit(1)
})

electron.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0)
})
