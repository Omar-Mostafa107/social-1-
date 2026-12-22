export const LangEnum = Object.freeze({
  ar: 0,
  en: 1
} as const)

export type LangEnumType = (typeof LangEnum)[keyof typeof LangEnum]
