import { z } from "zod"
import { gf, PrivacyEnum } from "../../common/index.js"

const privacy = () => z.coerce.number().pipe(z.enum(PrivacyEnum))

export const createPostSchema = (lang: number | string) =>
  z
    .object({
      body: z.strictObject({
        content: z.string().trim().min(1).max(5000).optional(),
        privacy: privacy().optional()
      }),
      files: z.array(gf.file(lang)).max(5).optional()
    })
    .superRefine(({ body, files }, ctx) => {
      if ((files?.length ?? 0) < 1 && !body.content) {
        ctx.addIssue({
          message: "post cant be empty",
          code: "custom",
          path: ["body", "content"]
        })
      }
    })

export const updatePostSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      postId: gf.id(lang)
    }),
    body: z
      .strictObject({
        content: z.string().trim().max(5000).optional(),
        privacy: privacy().optional()
      })
      .refine((body) => Object.keys(body).length > 0, { error: "nothing to update" })
  })

export const postIdSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      postId: gf.id(lang)
    })
  })

export const listPostsSchema = (lang: number | string) =>
  z.object({
    query: z.strictObject({
      limit: gf.limit(lang),
      page: gf.page(lang)
    })
  })

export const postListByIdSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      postId: gf.id(lang)
    }),
    query: z.strictObject({
      limit: gf.limit(lang),
      page: gf.page(lang)
    })
  })

export const userPostsSchema = (lang: number | string) =>
  z.object({
    params: z.strictObject({
      userId: gf.id(lang)
    }),
    query: z.strictObject({
      limit: gf.limit(lang),
      page: gf.page(lang)
    })
  })
