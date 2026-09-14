import { createContext, useContext, useState, useCallback, useEffect, useMemo, ReactNode } from 'react'
import { LangCode, languages, t as translate, TranslationKey } from '@/i18n/translations'

interface LanguageContextType {
  lang: LangCode
  setLang: (lang: LangCode) => void
  t: (key: TranslationKey) => string
}

const STORAGE_KEY = 'cosmic-space.lang'
/** Pre-rename key, still read once so returning visitors keep their language. */
const LEGACY_STORAGE_KEY = 'bwl.lang'
const DEFAULT_LANG: LangCode = 'en'

const LanguageContext = createContext<LanguageContextType>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  t: (key) => key,
})

function isLangCode(value: string | null): value is LangCode {
  return !!value && languages.some((l) => l.code === value)
}

/** Saved choice first, then the browser's preferred language, then English. */
function detectLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLangCode(saved)) return saved

    // One-time migration off the old key so the rename does not silently
    // discard a preference someone already set.
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (isLangCode(legacy)) {
      window.localStorage.setItem(STORAGE_KEY, legacy)
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
      return legacy
    }
  } catch {
    // localStorage can throw in private mode or with cookies blocked.
  }
  for (const preferred of navigator.languages ?? [navigator.language]) {
    const base = preferred.split('-')[0]
    if (isLangCode(base)) return base
  }
  return DEFAULT_LANG
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Always render English on the server so hydration matches, then adopt the
  // stored or detected language on mount.
  const [lang, setLangState] = useState<LangCode>(DEFAULT_LANG)

  useEffect(() => {
    setLangState(detectLang())
  }, [])

  // Keep this effect free of writes. Persisting `lang` here would run once with
  // the default 'en' before the detected value is committed and clobber the
  // stored preference — and StrictMode's double-invoked effects make that
  // clobber stick. Only an explicit choice writes to storage.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((newLang: LangCode) => {
    setLangState(newLang)
    try {
      window.localStorage.setItem(STORAGE_KEY, newLang)
    } catch {
      // Non-fatal: the preference just will not survive a reload.
    }
  }, [])

  const tFn = useCallback((key: TranslationKey) => translate(lang, key), [lang])

  const value = useMemo(() => ({ lang, setLang, t: tFn }), [lang, setLang, tFn])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}
