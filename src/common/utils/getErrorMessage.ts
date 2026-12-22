import { LangEnum } from "../enums/lang.enum.js"

const messages = {
  shortPassword: {
    ar: "كلمة السر قصيرة جدا (8 حروف على الأقل)",
    en: "password is too short (min 8 characters)"
  },
  invalidEmail: {
    ar: "إيميل غير صالح",
    en: "Invalid Email"
  },
  invalidUsername: {
    ar: "اسم المستخدم لازم يكون حروف إنجليزي أو أرقام أو _ أو . فقط",
    en: "username can contain only letters, numbers, _ and ."
  }
} as const

export type MessageKey = keyof typeof messages

const resolveLang = (lang?: number | string): "ar" | "en" => {
  if (lang === LangEnum.ar || lang === String(LangEnum.ar)) return "ar"
  if (typeof lang === "string" && lang.toLowerCase().startsWith("ar")) return "ar"
  return "en"
}

export default function getErrorMessage(key: MessageKey, lang?: number | string): string {
  return messages[key]?.[resolveLang(lang)] ?? key
}

export const keys = Object.freeze(
  Object.fromEntries(Object.keys(messages).map((k) => [k, k]))
) as { readonly [K in MessageKey]: K }
