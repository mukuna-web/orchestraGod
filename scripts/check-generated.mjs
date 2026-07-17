import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateAllHostConfigs, writeHostConfigs } from '../dist/config/generator.js'
import { loadManifest } from '../dist/manifest/load.js'

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const temporary = await mkdtemp(join(tmpdir(), 'orchestra-generated-'))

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

try {
  const manifest = await loadManifest(join(repositoryRoot, 'orchestra.manifest.json'))
  await writeHostConfigs(temporary, generateAllHostConfigs(manifest))
  const expectedRoot = join(repositoryRoot, 'examples/generated')
  const generatedFiles = (await walk(temporary)).map((path) => relative(temporary, path)).sort()
  const committedFiles = (await walk(expectedRoot)).map((path) => relative(expectedRoot, path)).sort()
  if (JSON.stringify(generatedFiles) !== JSON.stringify(committedFiles)) {
    throw new Error('generated file list is stale; run npm run generate')
  }
  for (const path of generatedFiles) {
    const [generated, committed] = await Promise.all([
      readFile(join(temporary, path), 'utf8'),
      readFile(join(expectedRoot, path), 'utf8')
    ])
    if (generated !== committed) {
      throw new Error(path + ' is stale; run npm run generate')
    }
  }
  process.stdout.write('generated configurations are current\n')
} finally {
  await rm(temporary, { recursive: true, force: true })
}
