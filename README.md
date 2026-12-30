# Vision by Tom — photography portfolio

Extract the entire ZIP before starting. Keep the folders together so the shared fonts resolve correctly.

## Run locally

Install Node.js 24 with npm. Open a terminal in the extracted Vision-by-Tom folder containing this README and package.json.

```sh
npm ci
npm run dev
```

The first command downloads the locked dependencies for your operating system. Open the Local URL printed by Vite. Press Ctrl+C to stop the server.

## Build and preview

```sh
npm run build
npm run preview
```

Open the URL printed by Vite. For static hosting, publish the contents of vision-by-tom/dist together. A prebuilt copy is included. Serve it over HTTP instead of double-clicking index.html.

## Project files

- vision-by-tom/src contains React components, CSS, animation logic and gallery manifests.
- vision-by-tom/public contains the local photographs, videos, posters and branding.
- vision-by-tom/source-photos contains the bundled Behance source collection.
- src/assets/orbit contains the three fonts referenced by the stylesheet.
- The root package.json uses portfolio-specific launch scripts with the original dependencies and lockfile. workspace-config/package.json preserves the original shared workspace manifest for reference.
- vision-by-tom/README.md covers optional photo imports. No import is needed to run or build. Only run importers on a backup if you intend to regenerate galleries, as they can overwrite curated data. Some import examples require separate original photo folders.
