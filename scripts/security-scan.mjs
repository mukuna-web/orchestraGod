import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'

const SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bgh[opusr]_[A-Za-z0-9]{30,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g
]
const TEXT_EXTENSIONS = /\.(?:ts|mjs|json|md|yml|yaml|toml|sh)$/
const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((path) => path.length > 0 && TEXT_EXTENSIONS.test(path))
const findings = []

for (const path of tracked) {
  const content = await readFile(path, 'utf8')
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(content)) {
      findings.push(path + ' matches secret pattern ' + pattern.source)
    }
    pattern.lastIndex = 0
  }
}

if (findings.length > 0) {
  process.stderr.write(findings.join('\n') + '\n')
  process.exitCode = 1
} else {
  process.stdout.write('security scan passed for ' + String(tracked.length) + ' files\n')
}
