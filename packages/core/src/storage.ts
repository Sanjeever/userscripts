declare const __USERSCRIPT_ID__: string

export function storageKey(feature: string, key: string) {
  return __USERSCRIPT_ID__ === feature ? key : `${feature}:${key}`
}
