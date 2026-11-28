#!/usr/bin/env node
// Vendors the px repository viewer (a dependency-free static app built and
// owned by the px repo) into public/viewer, with a checksum manifest.
//
//   node scripts/vendor-viewer.mjs          copy from the px checkout and write the manifest
//   node scripts/vendor-viewer.mjs --check  verify public/viewer matches its manifest
//
// Source: $PX_VIEWER_SOURCE, else the sibling checkout ../../px/viewer.
import {createHash} from 'node:crypto'
import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const target = path.join(root, 'public', 'viewer')
const source = path.resolve(process.env.PX_VIEWER_SOURCE ?? path.join(root, '..', '..', 'px', 'viewer'))
const MANIFEST = 'MANIFEST.json'
const FILES = ['index.html', 'app.js', 'api.js', 'styles.css']

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')

async function digests(directory) {
  const entries = {}
  for (const name of FILES) entries[name] = sha256(await readFile(path.join(directory, name)))
  return entries
}

async function check() {
  const manifest = JSON.parse(await readFile(path.join(target, MANIFEST), 'utf8'))
  const actual = await digests(target)
  const present = (await readdir(target)).filter((name) => name !== MANIFEST).sort()
  const mismatched = FILES.filter((name) => actual[name] !== manifest.files[name])
  if (mismatched.length > 0 || present.join() !== [...FILES].sort().join()) {
    console.error(`public/viewer does not match ${MANIFEST}: ${mismatched.join(', ') || 'unexpected files'}`)
    process.exit(1)
  }
  console.log(`public/viewer matches its manifest (${FILES.length} files).`)
}

async function vendor() {
  const files = await digests(source)
  await rm(target, {recursive: true, force: true})
  await mkdir(target, {recursive: true})
  for (const name of FILES) await cp(path.join(source, name), path.join(target, name))
  await writeFile(path.join(target, MANIFEST), `${JSON.stringify({source: 'px/viewer', files}, null, 2)}\n`)
  console.log(`Vendored ${FILES.length} viewer files from ${source}.`)
}

await (process.argv.includes('--check') ? check() : vendor())
