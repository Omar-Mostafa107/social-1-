import { z } from "zod"
import { gf } from "../../common/index.js"

export const userProfileSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      userId: gf.id(lang)
    }),
    query: z.strictObject({
      data: z.coerce.number({ error: "not a number" }).optional()
    })
  })
