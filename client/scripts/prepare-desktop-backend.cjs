const { spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

if (process.platform !== 'win32') {
  console.error('A standalone Windows backend must be built on Windows. Use the GitHub Windows workflow or run this command on Windows.')
  process.exit(1)
}

const clientRoot = path.resolve(__dirname, '..')
const projectRoot = path.resolve(clientRoot, '..')
const serverRoot = path.join(projectRoot, 'server')
const outputRoot = path.join(clientRoot, '.desktop-build')
const workRoot = path.join(clientRoot, '.desktop-work')
const python = process.env.PYTHON_EXECUTABLE || 'py'
const pythonPrefix = process.env.PYTHON_EXECUTABLE ? [] : ['-3']

fs.rmSync(outputRoot, { recursive: true, force: true })
fs.rmSync(workRoot, { recursive: true, force: true })
const result = spawnSync(python, [...pythonPrefix, '-m', 'PyInstaller',
  '--noconfirm', '--clean', '--onedir', '--name', 'livecontrol-backend',
  '--paths', serverRoot, '--collect-all', 'django', '--collect-submodules', 'api',
  '--collect-submodules', 'server', '--distpath', outputRoot, '--workpath', workRoot,
  '--specpath', workRoot, path.join(serverRoot, 'manage.py')], {
  cwd: projectRoot, stdio: 'inherit',
})
if (result.status !== 0) process.exit(result.status || 1)
