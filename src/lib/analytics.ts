/**
 * Google Analytics 4 helpers.
 *
 * The measurement ID comes from NEXT_PUBLIC_GA_ID. When it is unset — local
 * development, a fork, a preview build — every function here is a no-op and no
 * script is loaded, so the site works exactly as before.
 */

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID ?? ''

/** True only when a measurement ID is configured. */
export const analyticsEnabled = GA_MEASUREMENT_ID.length > 0

type GtagArgs =
  | ['js', Date]
  | ['config', string, Record<string, unknown>?]
  | ['event', string, Record<string, unknown>?]
  | ['set', Record<string, unknown>]

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: GtagArgs) => void
  }
}

function gtag(...args: GtagArgs): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag(...args)
}

/**
 * Records a page view.
 *
 * The site routes on the client (`/` <-> `/planet/[id]`), and GA4's automatic
 * page_view only fires when the tag first loads. The tag is configured with
 * `send_page_view: false` and this is called on every completed route change
 * instead, so client-side navigations are not lost.
 */
export function pageview(url: string): void {
  if (!analyticsEnabled) return
  gtag('event', 'page_view', {
    page_path: url,
    page_location: window.location.href,
    page_title: document.title,
  })
}

/** Records a custom event, e.g. trackEvent('select_planet', { planet: 'saturn' }). */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (!analyticsEnabled) return
  gtag('event', name, params)
}
