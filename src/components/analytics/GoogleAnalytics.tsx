import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Script from 'next/script'
import { GA_MEASUREMENT_ID, analyticsEnabled, pageview } from '@/lib/analytics'

/**
 * Runs `fn` once the document title has settled.
 *
 * `next/head` writes <title> asynchronously, after `routeChangeComplete` has
 * already fired — measured here, the new title was still not in place a full
 * macrotask later. Sending the hit immediately therefore reported every planet
 * page under the *previous* page's title. Watching the element is exact; the
 * timeout is the escape hatch for two routes that legitimately share a title.
 */
function whenTitleSettles(fn: () => void, timeoutMs = 1000): () => void {
  const titleEl = typeof document !== 'undefined' ? document.querySelector('title') : null
  if (!titleEl) {
    fn()
    return () => {}
  }

  let settled = false
  const finish = () => {
    if (settled) return
    settled = true
    observer.disconnect()
    clearTimeout(timer)
    fn()
  }

  const observer = new MutationObserver(finish)
  observer.observe(titleEl, { childList: true, characterData: true, subtree: true })
  const timer = setTimeout(finish, timeoutMs)

  return () => {
    settled = true
    observer.disconnect()
    clearTimeout(timer)
  }
}

/**
 * Loads the GA4 tag and reports client-side navigations.
 *
 * Renders nothing when NEXT_PUBLIC_GA_ID is unset, so no third-party script is
 * requested in development or in any deployment without the variable.
 */
export default function GoogleAnalytics() {
  const router = useRouter()

  useEffect(() => {
    if (!analyticsEnabled) return

    // `send_page_view: false` suppresses the tag's own hit; the first one is
    // sent here, where the title is already correct on a fresh load.
    pageview(router.asPath)

    let cancelPending: (() => void) | null = null
    const onRouteChange = (url: string) => {
      // A second navigation before the first settled: drop the stale watcher.
      cancelPending?.()
      cancelPending = whenTitleSettles(() => pageview(url))
    }

    router.events.on('routeChangeComplete', onRouteChange)
    return () => {
      cancelPending?.()
      router.events.off('routeChangeComplete', onRouteChange)
    }
    // Subscribes once. `router.events` is stable, and `asPath` is only read for
    // the initial hit — re-running on every navigation would double-count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.events])

  if (!analyticsEnabled) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: false });
        `}
      </Script>
    </>
  )
}
