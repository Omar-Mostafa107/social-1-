import { z } from "zod"
import { GenderEnum, gf, logoutEnum } from "../../common/index.js"

export const loginSchema = (lang: number | string) =>
  z.object({
    body: z.strictObject({
      email: gf.email(lang),
      password: z.string().min(1).max(128)
    })
  })

export const signupSchema = (lang: number | string) =>
  z.object({
    body: z
      .strictObject({
        email: gf.email(lang),
        password: gf.password(lang),
        confirmPassword: z.string(),
        fullName: z.string({ error: "not a string" }).trim().min(2, { error: "minimum is 2" }).max(100),
        username: gf.username(lang),
        phone: gf.phone(lang).optional(),
        gender: z.enum(GenderEnum).optional()
      })
      .superRefine(({ password, confirmPassword }, ctx) => {
        if (password !== confirmPassword) {
          ctx.addIssue({
            code: "custom",
            path: ["confirmPassword"],
            message: "confirm password don't match password"
          })
        }
      })
  })

export const confirmEmailSchema = (lang: number | string) =>
  z.object({
    body: z.strictObject({
      email: gf.email(lang),
      otp: gf.otp(lang)
    })
  })

export const resendOtpSchema = (lang: number | string) =>
  z.object({
    body: z.strictObject({
      email: gf.email(lang)
    })
  })

export const forgetPasswordSchema = resendOtpSchema

export const verifyForgetPasswordSchema = confirmEmailSchema

export const resetPasswordSchema = (lang: number | string) =>
  z.object({
    body: z.strictObject({
      email: gf.email(lang),
      otp: gf.otp(lang),
      newPassword: gf.password(lang)
    })
  })

export const loginWithGmailSchema = (_lang: number | string) =>
  z.object({
    body: z.strictObject({
      idToken: z.string().min(10)
    })
  })

export const logoutSchema = (_lang: number | string) =>
  z.object({
    body: z
      .strictObject({
        action: z.coerce.number().pipe(z.enum(logoutEnum)).optional()
      })
      .optional()
  })
