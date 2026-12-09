// Inject the server-rendered markup of each page into the built HTML, then drop the SSR bundle.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const ssrDir = `${root}.ssr/`
const entry = (await readdir(ssrDir)).find((f) => /^prerender\.m?js$/.test(f))
if (!entry) throw new Error('SSR bundle missing: run vite build --ssr first')
const { pages } = await import(pathToFileURL(ssrDir + entry).href)

for (const [file, render] of Object.entries(pages)) {
  const path = `${root}dist/${file}`
  const html = await readFile(path, 'utf8')
  if (!html.includes('<!--app-->')) throw new Error(`No <!--app--> slot in ${file}`)
  await writeFile(path, html.replace('<!--app-->', render()))
  console.log(`prerendered ${file}`)
}
await rm(ssrDir, { recursive: true, force: true })
