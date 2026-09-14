/** Site-wide constants shared by the footer, the planet pages and the metadata. */

export const SITE_URL = 'https://neweb-two.vercel.app'

/** Owner of the site and of its content. Matches the wordmark in logo.png. */
export const OWNER = {
  name: 'Cosmic Space',
} as const

/** Studio credited with designing and building the site. */
export const CREATOR = {
  name: 'Visual Solution',
  url: 'https://visual-solution.vercel.app',
  instagram: 'https://www.instagram.com/visualsolution.com.ar/',
} as const

/** e.g. "© 2026 Cosmic Space" — the year is resolved at render time. */
export function copyrightLine(year: number = new Date().getFullYear()): string {
  return `© ${year} ${OWNER.name}`
}
