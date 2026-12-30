import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const app = fileURLToPath(new URL('.', import.meta.url))
const input = resolve(process.argv[2] ?? join(app, '..', 'Vision by Tom'))
const curation = process.argv[3] && resolve(process.argv[3])
const collectionName = process.argv[4] ?? 'photos'
if (!/^[a-z][a-z\d-]*$/.test(collectionName)) throw new Error('Invalid collection name')
const output = join(app, 'public', 'photos')
const manifestPath = join(app, 'src', `${collectionName}.json`)
const photoTypes = /\.(?:jpe?g|png|webp|avif|tiff?)$/i
const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const standardWidths = [640, 1280, 1920, 2560]
const categoryNames = [
  [/^(portraits?|headshots?)( photography)?$/, 'Portrait Photography'],
  [/^(weddings?|bridal)( photography)?$/, 'Wedding Photography'],
  [/^fashion( photography)?$/, 'Fashion Photography'],
  [/^(automotive|bikes|cars|motorcycles)( photography)?$/, 'Automotive Photography'],
  [/^(travel|lifestyle|travel (and |& )?lifestyle)( photography)?$/, 'Travel & Lifestyle'],
  [/^events?( photography)?$/, 'Events'],
  [/^creative( photography)?$/, 'Creative Photography'],
  [/^products?( photography)?$/, 'Product Photography'],
  [/^editorial( photography)?$/, 'Editorial Photography'],
]

function titleFromName(name) {
  const spaced = name.replace(/[_-]+/g, ' ').trim()
  return spaced.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
}

async function readFolder(folder) {
  const entries = await readdir(folder, { withFileTypes: true })
  return entries.filter(({ name }) => !name.startsWith('.')).sort((a, b) => order.compare(a.name, b.name))
}

async function readSettings(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
}

async function projectAt(folder, category = null) {
  const entries = await readFolder(folder)
  const files = entries.filter((item) => item.isFile() && photoTypes.test(item.name))
  if (files.length === 0) return null
  const settings = await readSettings(join(folder, 'project.json'))
  if (settings.cover && !files.some(({ name }) => name === settings.cover)) {
    throw new Error(`Cover "${settings.cover}" is missing from ${folder}`)
  }
  return {
    folder,
    files,
    title: settings.title ?? titleFromName(basename(folder)),
    category: settings.category ?? category,
    order: settings.order ?? Infinity,
    cover: settings.cover ?? files[0].name,
    alt: settings.alt ?? {},
  }
}

async function discoverProjects(entries) {
  const projects = []
  const loose = await projectAt(input)
  if (loose) projects.push(loose)

  for (const directory of entries.filter((entry) => entry.isDirectory() && entry.name !== '_site')) {
    const folder = join(input, directory.name)
    const label = titleFromName(directory.name)
    const category = categoryNames.find(([pattern]) => pattern.test(label.toLowerCase()))?.[1]
    const project = await projectAt(folder, category)
    if (project) {
      projects.push(project)
      continue
    }
    for (const entry of await readFolder(folder)) {
      if (!entry.isDirectory()) continue
      const nested = await projectAt(join(folder, entry.name), category ?? label)
      if (nested) projects.push(nested)
    }
  }
  return projects.sort((a, b) => a.order - b.order || order.compare(a.title, b.title))
}

async function readCuration(entries) {
  const selection = JSON.parse(await readFile(curation, 'utf8'))
  const filenames = new Set(entries.filter((file) => file.isFile() && photoTypes.test(file.name)).map(({ name }) => name))
  const check = (photo) => {
    if (!filenames.has(photo.file)) throw new Error(`Photo "${photo.file}" is missing from ${input}`)
    return photo
  }
  const projects = selection.projects.map(({ title, category, section, cover, photos }) => {
    const selected = photos.map(check)
    const coverFile = cover ?? selected[0]?.file
    if (!selected.some(({ file }) => file === coverFile)) throw new Error(`Missing cover for "${title}"`)
    return {
      folder: input,
      title,
      category,
      section,
      cover: coverFile,
      files: selected.map(({ file }) => ({ name: file })),
      alt: Object.fromEntries(selected.map(({ file, alt }) => [file, alt])),
    }
  })
  return {
    projects,
    hero: selection.hero && check(selection.hero),
    about: selection.about && check(selection.about),
    siteFolder: input,
  }
}

async function readOrganizedFolders(entries) {
  const projects = await discoverProjects(entries)
  const siteFolder = join(input, '_site')
  const siteFiles = entries.some((entry) => entry.isDirectory() && entry.name === '_site')
    ? await readFolder(siteFolder)
    : []
  const settings = await readSettings(join(siteFolder, 'photos.json'))
  const sitePhoto = (role, defaultAlt) => {
    const entry = siteFiles.find((file) =>
      file.isFile() && photoTypes.test(file.name) && basename(file.name, extname(file.name)).toLowerCase() === role,
    )
    return entry && { file: entry.name, alt: settings[role] ?? defaultAlt }
  }
  return {
    projects,
    hero: sitePhoto('hero', 'Featured photograph by Vision by Tom'),
    about: sitePhoto('about', 'Kali Raj'),
    siteFolder,
  }
}

async function makePhoto(file, alt, name, batch) {
  const original = sharp(file)
  const { autoOrient } = await original.metadata()
  const { width, height } = autoOrient
  const largestWidth = Math.min(width, standardWidths.at(-1))
  const widths = [...standardWidths.filter((size) => size < largestWidth), largestWidth]
  const photo = { alt, width, height, sources: [] }

  for (const size of widths) {
    const filename = `${name}-${size}.webp`
    await original.clone().autoOrient().resize({ width: size, fastShrinkOnLoad: false }).webp({ quality: 87 })
      .toFile(join(batch, filename))
    photo.sources.push({ width: size, file: `photos/${basename(batch)}/${filename}` })
  }
  return photo
}

async function importPhotos() {
  const entries = await readFolder(input)
  const collection = curation ? await readCuration(entries) : await readOrganizedFolders(entries)
  const { projects, siteFolder } = collection

  if (projects.length === 0 && !collection.hero && !collection.about) {
    throw new Error(`No supported photos found in ${input}`)
  }

  const previous = await readSettings(manifestPath)
  await mkdir(output, { recursive: true })
  const batch = await mkdtemp(join(output, 'gallery-'))

  try {
    const manifest = { hero: null, about: null, projects: [] }
    for (const role of ['hero', 'about']) {
      const photo = collection[role]
      if (!photo) continue
      manifest[role] = { ...await makePhoto(join(siteFolder, photo.file), photo.alt, role, batch), projectId: photo.projectId }
    }

    for (const [index, project] of projects.entries()) {
      const id = `${collectionName === 'photos' ? 'project' : collectionName}-${index + 1}`
      const record = { id, title: project.title, category: project.category, section: project.section, cover: null, photos: [] }
      for (const [position, { name }] of project.files.entries()) {
        const photo = await makePhoto(
          join(project.folder, name),
          project.alt[name] ?? `${project.title}, photograph ${position + 1}`,
          `${id}-${position + 1}`,
          batch,
        )
        record.photos.push(photo)
        if (project.cover === name) record.cover = photo
      }
      manifest.projects.push(record)
    }

    const tempManifest = join(batch, 'manifest.json')
    await writeFile(tempManifest, JSON.stringify(manifest, null, 2) + '\n')
    await rename(tempManifest, manifestPath)
  } catch (error) {
    await rm(batch, { recursive: true, force: true })
    throw error
  }

  const previousPhoto = previous.hero ?? previous.about ?? previous.projects?.[0]?.cover
  const previousBatch = previousPhoto?.sources?.[0]?.file.match(/^photos\/(gallery-[\da-zA-Z]{6})\//)?.[1]
  if (previousBatch && previousBatch !== basename(batch)) {
    await rm(join(output, previousBatch), { recursive: true, force: true })
  }
  console.log(`Imported ${projects.length} projects from ${input}`)
}

try {
  await importPhotos()
} catch (error) {
  console.error(`Photo import failed: ${error.message}`)
  process.exitCode = 1
}
