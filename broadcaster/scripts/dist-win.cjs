const crypto = require('node:crypto')
const fs = require('node:fs')
const fsp = require('node:fs/promises')
const https = require('node:https')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { pipeline } = require('node:stream/promises')

const projectDir = path.resolve(__dirname, '..')
const tempDir = path.join(projectDir, 'release', '.builder-tmp')
const electronDistDir = path.join(projectDir, 'release', 'electron-dist')
const staleLockAgeMs = 10 * 60 * 1000
const expectedChecksums = {
  '45.7.0': '911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82',
}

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

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const input = fs.createReadStream(filePath)
    input.on('error', reject)
    input.on('data', chunk => hash.update(chunk))
    input.on('end', () => resolve(hash.digest('hex')))
  })
}

function requestWithRedirects(url, startByte, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const headers = { 'User-Agent': 'video-broadcaster-builder' }
    if (startByte > 0) {
      headers.Range = `bytes=${startByte}-`
    }

    const request = https.get(url, { headers }, response => {
      const redirect = response.headers.location
      if (response.statusCode >= 300 && response.statusCode < 400 && redirect) {
        response.resume()
        if (redirectsLeft === 0) {
          reject(new Error('Too many redirects while downloading Windows Electron.'))
          return
        }
        resolve(requestWithRedirects(new URL(redirect, url), startByte, redirectsLeft - 1))
        return
      }

      if (response.statusCode !== 200 && response.statusCode !== 206) {
        response.resume()
        reject(new Error(`Windows Electron download returned HTTP ${response.statusCode}.`))
        return
      }

      resolve(response)
    })

    request.once('error', reject)
  })
}

function formatMiB(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MiB`
}

async function downloadElectronArchive(url, partialPath) {
  const existingBytes = (await fsp.stat(partialPath).catch(() => null))?.size ?? 0
  const response = await requestWithRedirects(url, existingBytes)
  const append = response.statusCode === 206 && existingBytes > 0
  const downloadedBefore = append ? existingBytes : 0
  const contentRange = response.headers['content-range']
  const totalBytes = contentRange
    ? Number(contentRange.match(/\/(\d+)$/)?.[1])
    : downloadedBefore + Number(response.headers['content-length'] ?? 0)
  let downloadedBytes = downloadedBefore
  let lastReport = 0

  response.on('data', chunk => {
    downloadedBytes += chunk.length
    if (Date.now() - lastReport >= 1000) {
      const percent = totalBytes ? Math.floor((downloadedBytes / totalBytes) * 100) : 0
      console.log(`Downloading Windows Electron: ${percent}% (${formatMiB(downloadedBytes)} / ${formatMiB(totalBytes)})`)
      lastReport = Date.now()
    }
  })

  await pipeline(response, fs.createWriteStream(partialPath, { flags: append ? 'a' : 'w' }))
  console.log(`Downloading Windows Electron: 100% (${formatMiB(downloadedBytes)} / ${formatMiB(totalBytes)})`)
}

async function ensureWindowsElectron() {
  const electronVersion = require(path.join(projectDir, 'node_modules', 'electron', 'package.json')).version
  const expectedChecksum = expectedChecksums[electronVersion]
  if (!expectedChecksum) {
    throw new Error(`No verified Windows Electron checksum is configured for Electron ${electronVersion}.`)
  }

  const archiveName = `electron-v${electronVersion}-win32-x64.zip`
  const archivePath = path.join(electronDistDir, archiveName)
  const partialPath = `${archivePath}.part`
  const url = `https://github.com/electron/electron/releases/download/v${electronVersion}/${archiveName}`
  await fsp.mkdir(electronDistDir, { recursive: true })

  if (await fsp.stat(archivePath).catch(() => null)) {
    if ((await hashFile(archivePath)) === expectedChecksum) {
      console.log(`Using verified cached Windows Electron: ${archiveName}`)
      return
    }
    await fsp.rm(archivePath, { force: true })
  }

  console.log(`Downloading ${archiveName}. This is a one-time, resumable download and has no overall timeout.`)
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await downloadElectronArchive(url, partialPath)
      const actualChecksum = await hashFile(partialPath)
      if (actualChecksum !== expectedChecksum) {
        await fsp.rm(partialPath, { force: true })
        throw new Error('Downloaded Windows Electron failed SHA-256 verification.')
      }
      await fsp.rename(partialPath, archivePath)
      console.log(`Verified Windows Electron: ${archiveName}`)
      return
    } catch (error) {
      if (attempt === 3) {
        throw error
      }
      console.warn(`Windows Electron download attempt ${attempt} failed: ${error.message}. Resuming shortly…`)
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }
}

async function main() {
  cleanStaleDownloadLocks()
  const environment = {
    ...process.env,
    TMPDIR: tempDir,
    TEMP: tempDir,
    TMP: tempDir,
  }

  run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], environment)
  await ensureWindowsElectron()

  const builder = path.join(projectDir, 'node_modules', '.bin', process.platform === 'win32' ? 'electron-builder.cmd' : 'electron-builder')
  run(builder, ['--win', 'nsis', '--x64', '--publish', 'never'], environment)
}

main().catch(error => {
  console.error(`Windows installer build failed: ${error.message}`)
  process.exitCode = 1
})
