import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const app = fileURLToPath(new URL('.', import.meta.url))
const originals = join(app, 'source-photos', 'behance')
const output = join(app, 'public', 'behance')
const manifestPath = join(app, 'src', 'behance-projects.json')
const widths = [640, 1280, 1920]

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'))
}

async function renderPhoto({ file, fullSize, alt }, source, target, relative) {
  const original = sharp(join(source, file))
  const { autoOrient: { width, height } } = await original.metadata()
  const maxWidth = Math.min(width, widths.at(-1))
  const sizes = [...widths.filter((size) => size < maxWidth), maxWidth]
  const sources = []

  for (const size of sizes) {
    const filename = `${basename(file, extname(file))}-${size}.webp`
    await original.clone().autoOrient().resize({ width: size }).webp({ quality: 86, effort: 3 })
      .toFile(join(target, filename))
    sources.push({ width: size, file: `${relative}/${filename}` })
  }
  return { alt, width, height, fullSize, sources }
}

async function importProject({ id, cover, alt, ...project }, batch) {
  const source = join(originals, id)
  const target = join(batch, id)
  const relative = `behance/${basename(batch)}/${id}`
  const origin = await readJson(join(source, 'sources.json'))
  const entries = Object.entries(origin).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
  if (entries.length !== alt.length || !entries[cover - 1]) {
    throw new Error(`Missing photograph, alt text, or cover for ${project.title}`)
  }

  await mkdir(target)
  const photos = []
  for (let index = 0; index < entries.length; index += 4) {
    const set = entries.slice(index, index + 4)
    const rendered = await Promise.allSettled(set.map(([file, fullSize], delta) =>
      renderPhoto({ file, fullSize, alt: alt[index + delta] }, source, target, relative),
    ))
    for (const photo of rendered) {
      if (photo.status === 'rejected') throw photo.reason
      photos.push(photo.value)
    }
  }
  console.log(`${project.title}: ${photos.length} images`)
  return { id: `behance-${id}`, ...project, cover: photos[cover - 1], photos }
}

const config = await readJson(join(app, 'behance-collections.json'))
const previous = await readJson(manifestPath)
await mkdir(output, { recursive: true })
const batch = await mkdtemp(join(output, 'gallery-'))

try {
  const manifest = []
  for (const project of config) manifest.push(await importProject(project, batch))
  const pendingManifest = join(batch, 'manifest.json')
  await writeFile(pendingManifest, JSON.stringify(manifest, null, 2) + '\n')
  await rename(pendingManifest, manifestPath)
} catch (error) {
  await rm(batch, { recursive: true, force: true })
  throw error
}

const previousBatch = previous[0]?.cover.sources[0]?.file.match(/^behance\/(gallery-[\da-zA-Z]{6})\//)?.[1]
if (previousBatch && previousBatch !== basename(batch)) {
  await rm(join(output, previousBatch), { recursive: true, force: true })
}
