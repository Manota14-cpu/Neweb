/**
 * Re-encodes the planet textures in public/textures.
 *
 * The originals are 2048x1024 JPEGs saved at near-maximum quality — roughly
 * 3.9 MB in total, all of which the landing page downloads because every
 * PlanetSVG references one. They are only ever drawn into a disc a few hundred
 * pixels across (or onto a sphere of similar size), so 1024x512 at quality 78
 * is indistinguishable and about a fifth of the bytes.
 *
 * Run with: npm run optimize:textures
 * Originals are kept in .asset-originals/ (outside public/) so this stays
 * reversible without shipping the heavy files.
 */
import { readdir, mkdir, copyFile, stat, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const TEXTURE_DIR = path.join(process.cwd(), 'public', 'textures')
// Backups live OUTSIDE public/ so they are never served or deployed.
const BACKUP_DIR = path.join(process.cwd(), '.asset-originals', 'textures')

const MAX_WIDTH = 1024
const JPEG_QUALITY = 78

function kb(bytes) {
  return `${(bytes / 1024).toFixed(0)} KB`
}

async function main() {
  if (!existsSync(TEXTURE_DIR)) {
    console.error(`No texture directory at ${TEXTURE_DIR}`)
    process.exit(1)
  }
  await mkdir(BACKUP_DIR, { recursive: true })

  const files = (await readdir(TEXTURE_DIR)).filter((f) => /\.(jpe?g|png)$/i.test(f))
  let before = 0
  let after = 0

  for (const file of files) {
    const src = path.join(TEXTURE_DIR, file)
    const backup = path.join(BACKUP_DIR, file)

    // Always re-encode from the pristine original, so re-running is idempotent.
    if (!existsSync(backup)) await copyFile(src, backup)

    const input = await readFile(backup)
    const image = sharp(input)
    const meta = await image.metadata()
    const width = Math.min(meta.width ?? MAX_WIDTH, MAX_WIDTH)

    const isPng = /\.png$/i.test(file)
    const output = isPng
      // The ring strip needs its alpha channel, so it stays PNG.
      ? await image.resize({ width, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true }).toBuffer()
      : await image.resize({ width, withoutEnlargement: true }).jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer()

    const originalSize = (await stat(backup)).size
    before += originalSize

    if (output.length >= originalSize) {
      console.log(`${file.padEnd(26)} ${kb(originalSize).padStart(8)} -> kept original (re-encode was larger)`)
      await writeFile(src, input)
      after += originalSize
      continue
    }

    await writeFile(src, output)
    after += output.length
    console.log(`${file.padEnd(26)} ${kb(originalSize).padStart(8)} -> ${kb(output.length).padStart(8)}  (${meta.width}x${meta.height} -> ${width}px wide)`)
  }

  console.log(`\nTotal ${kb(before)} -> ${kb(after)}  (${(100 - (after / before) * 100).toFixed(0)}% smaller)`)
  console.log(`Originals preserved in ${path.relative(process.cwd(), BACKUP_DIR)}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
