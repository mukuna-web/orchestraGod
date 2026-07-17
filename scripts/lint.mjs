import { readFile, readdir } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

const ROOTS = ['src', 'tests', 'scripts']
const SOURCE_EXTENSIONS = new Set(['.ts', '.mjs'])
const MAX_LINES = 800

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name)
      return entry.isDirectory() ? walk(path) : [path]
    })
  )
  return nested.flat()
}

const files = (await Promise.all(ROOTS.map(walk)))
  .flat()
  .filter((path) => SOURCE_EXTENSIONS.has(extname(path)))
const failures = []

for (const path of files) {
  const content = await readFile(path, 'utf8')
  const lines = content.split('\n')
  if (lines.length > MAX_LINES) {
    failures.push(relative('.', path) + ' exceeds ' + String(MAX_LINES) + ' lines')
  }
  if (path.startsWith('src/') && content.includes('console.log(')) {
    failures.push(relative('.', path) + ' contains console.log')
  }
  if (lines.some((line) => /[ \t]+$/.test(line))) {
    failures.push(relative('.', path) + ' contains trailing whitespace')
  }
}

if (failures.length > 0) {
  process.stderr.write(failures.join('\n') + '\n')
  process.exitCode = 1
} else {
  process.stdout.write('lint checks passed for ' + String(files.length) + ' files\n')
}
