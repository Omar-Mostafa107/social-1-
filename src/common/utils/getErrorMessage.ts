import { LangEnum } from "../enums/index.js"

const messages = {
  shortPassword: {
    ar: "كلمة السر قصيرة جدا",
    en: "password is too short"
  },
  invalidEmail: {
    ar: "إيميل غير صالح",
    en: "Invalid Email"
  }
} as const

export type MessageKey = keyof typeof messages
export type LocalizedMessage = (typeof messages)[MessageKey]

export default function getErrorMessage(
  key: MessageKey | LocalizedMessage,
  lang: number | string = LangEnum.en
): string {
  const langString = Number(lang) === LangEnum.ar ? "ar" : "en"
  if (typeof key === "string") {
    return messages[key][langString]
  }
  return key[langString]
}

export const keys = messages
