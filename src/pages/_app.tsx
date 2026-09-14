import type { AppProps } from 'next/app'
import Head from 'next/head'
import '@/styles/globals.css'
import { MotionConfig } from 'framer-motion'
import { LenisProvider } from '@/hooks/useLenis'
import { LanguageProvider } from '@/contexts/LanguageContext'
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics'
import { OWNER } from '@/lib/site'

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <LanguageProvider>
      {/* Page-level defaults. `_document` is rendered once per request and is
          not the right place for <title>; per-page <Head> overrides these. */}
      <Head>
        <title>{`${OWNER.name} — Solar System & Space Exploration`}</title>
        <meta
          name="description"
          content="Journey across the Solar System through an immersive, cinematic experience. Explore planets, discoveries, black holes, and the infinite universe."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* Inert unless NEXT_PUBLIC_GA_ID is set. */}
      <GoogleAnalytics />
      {/* `reducedMotion="user"` makes Framer Motion honour the OS setting; the
          CSS media query alone does not reach JS-driven animation. */}
      <MotionConfig reducedMotion="user">
        <LenisProvider>
          {/* No <AnimatePresence mode="wait"> here on purpose. It withholds the
              incoming page until the outgoing one finishes its exit animation,
              so any stalled animation — a backgrounded tab throttling rAF, a
              slow device, a descendant that never settles — leaves the URL on
              the new route while the old page stays on screen forever. Each
              page fades itself in instead; navigation can no longer hang. */}
          <Component {...pageProps} key={router.route} />
        </LenisProvider>
      </MotionConfig>
    </LanguageProvider>
  )
}
