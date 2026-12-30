# Vision by Tom

This standalone React and Tailwind site uses the workspace’s existing dependencies. Run these commands from the workspace root.

```sh
npm exec -- vite --config vision-by-tom/vite.config.js
npm exec -- vite build --config vision-by-tom/vite.config.js
```

The production site builds to `vision-by-tom/dist`.

## Behance galleries

The published image files are under `source-photos/behance`, one folder per project with a `sources.json` file recording each image URL. Keep the numbered filenames in the order you want them displayed. Edit project titles, categories, covers, and alt text in `behance-collections.json`, then rebuild the responsive gallery files.

```sh
node vision-by-tom/import-behance-photos.mjs
```

The build serves responsive copies. Selecting an image inside a Behance project opens the largest published version. The gallery header links to the original project, including any video it contains.

## Importing photographs

Place the original `Vision by Tom` folder at the workspace root, or pass its path to the importer.

```sh
node vision-by-tom/import-photos.mjs "/path/to/Vision by Tom"
```

For the current flat collection, pass `curation.json` as the second argument to reuse the project groupings, image order, cover selections, and alt text.

```sh
node vision-by-tom/import-photos.mjs "/path/to/kali" vision-by-tom/curation.json
```

The `k new` folder uses its own curation and manifest alongside the earlier photographs.

```sh
node vision-by-tom/import-photos.mjs "/path/to/k new" vision-by-tom/k-new-curation.json k-new-photos
```

Use one folder per project. To group projects by photography category, use `Category/Project` folders. Familiar names such as `Portraits` or `Automotive` are also recognized when those folders contain photographs directly. The site displays filters for categories present in the gallery. The importer creates responsive WebP variants and retains the aspect ratio of each original.

Add `_site/hero.jpg` or `_site/about.jpg` for dedicated images. Other supported extensions work with the same base names. If there is no dedicated hero, the site selects the first landscape cover, or the first cover if all covers are portrait images.

Each project can have a `project.json` file containing optional presentation details. Set `cover` to the exact filename of the photograph to feature, and add descriptive alt text for the gallery photos.

```json
{
  "title": "Project title",
  "category": "Automotive Photography",
  "order": 1,
  "cover": "01.jpg",
  "alt": {
    "01.jpg": "Description of what this photograph shows"
  }
}
```

Alt text for dedicated hero and about photographs goes in `_site/photos.json`, keyed by `hero` and `about`.

