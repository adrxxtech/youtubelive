const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const projectDir = path.resolve(__dirname, '..')
const tempDir = path.join(projectDir, 'release', '.builder-tmp')
const staleLockAgeMs = 10 * 60 * 1000

function cleanStaleDownloadLocks() {
  fs.mkdirSync(tempDir, { recursive: true })

  for (const entry of fs.readdirSync(tempDir, { withFileTypes: true })) {
    if (!entry.name.startsWith('eb-dl-') || !entry.name.endsWith('.lock.lock')) {
      continue
    }

    const lockPath = path.join(tempDir, entry.name)
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs
    if (ageMs > staleLockAgeMs) {
      fs.rmSync(lockPath, { recursive: true, force: true })
      console.log(`Removed stale Electron download lock: ${entry.name}`)
    }
  }
}

function run(command, args, environment) {
  const result = spawnSync(command, args, {
    cwd: projectDir,
    env: environment,
    stdio: 'inherit',
    shell: process.platform === 'win32' && command.endsWith('.cmd'),
  })

  if (result.error) {
    throw result.error
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

cleanStaleDownloadLocks()

const environment = {
  ...process.env,
  TMPDIR: tempDir,
  TEMP: tempDir,
  TMP: tempDir,
}

console.log('Building the Windows installer. The first build downloads the ~159 MB Windows Electron runtime; this can take several minutes on a slow connection.')
run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], environment)

const builder = path.join(projectDir, 'node_modules', '.bin', process.platform === 'win32' ? 'electron-builder.cmd' : 'electron-builder')
run(builder, ['--win', 'nsis', '--x64', '--publish', 'never'], environment)
