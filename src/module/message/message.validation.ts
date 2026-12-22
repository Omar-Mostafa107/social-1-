import { z } from "zod"
import { FilterTypeEnum, gf } from "../../common/index.js"

export const createMessageSchema = (lang: number | string) =>
  z
    .object({
      body: z.strictObject({
        receiverId: gf.id(lang),
        senderId: gf.id(lang).optional(),
        content: z.string().min(5).max(5000).optional()
      }),
      files: z.array(gf.file(lang)).optional()
    })
    .superRefine(({ body, files }, ctx) => {
      if ((files?.length ?? 0) < 1 && !body.content) {
        ctx.addIssue({
          message: "message cant be empty",
          code: "custom",
          path: ["body", "content"]
        })
      }
    })

export const getMessagesSchema = (lang: number | string) =>
  z.object({
    query: z.strictObject({
      limit: gf.limit(lang),
      page: gf.page(lang),
      type: z.coerce.number().pipe(z.enum(FilterTypeEnum)).default(FilterTypeEnum.ALL)
    })
  })

export const deleteMessagesSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      messageId: gf.id(lang)
    })
  })
