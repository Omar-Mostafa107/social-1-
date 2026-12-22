import { z } from "zod"
import getErrorMessage, { keys } from "./getErrorMessage.js"
import { Types } from "mongoose"

const gf = {
  password: (lang: number | string) =>
    z.string().min(5, { error: getErrorMessage(keys.shortPassword, lang) }).max(20),
  id: (_lang?: number | string) =>
    z.string().length(24).refine((data) => Types.ObjectId.isValid(data)),
  file: (_lang?: number | string) =>
    z.strictObject({
      fieldname: z.string(),
      originalname: z.string(),
      encoding: z.string(),
      mimetype: z.string(),
      size: z.number(),
      path: z.string(),
      destination: z.string().optional(),
      filename: z.string().optional(),
      buffer: z.instanceof(Buffer).optional()
    }),
  limit: (_lang?: number | string) => z.coerce.number().default(10),
  page: (_lang?: number | string) => z.coerce.number().default(1)
}

export default gf
