export const localeLabels = {
  en: "English",
  "zh-CN": "简体中文",
} as const

export type Locale = keyof typeof localeLabels
export type Translations<Messages> = Record<Locale, Messages>

export const defaultLocale: Locale = "en"

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(localeLabels, value)
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : defaultLocale
}
