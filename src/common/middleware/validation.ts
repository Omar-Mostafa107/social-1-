import type { RequestHandler } from "express"
import type { ZodType } from "zod"

type SchemaFactory = (lang: number | string) => ZodType

export const validation = (schema: SchemaFactory): RequestHandler => {
  return (req, _res, next) => {
    const rawLang = req.headers["accept-language"]
    const lang = Array.isArray(rawLang) ? rawLang[0] : (rawLang ?? 1)

    const { success, error, data } = schema(lang).safeParse({
      params: req.params,
      body: req.body,
      query: req.query,
      headers: req.headers,
      file: req.file,
      files: req.files
    })

    if (!success) {
      throw error
    }

    req.validate = data as NonNullable<Express.Request["validate"]>
    next()
  }
}
