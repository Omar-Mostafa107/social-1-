import { unlink } from "node:fs/promises"
import { resolve, sep } from "node:path"

export const UPLOADS_ROOT = resolve("uploads")

export const removeFiles = async (paths: Array<string | undefined | null> | string = []): Promise<void> => {
  const list = (Array.isArray(paths) ? paths : [paths]).filter(
    (p): p is string => typeof p === "string" && p.startsWith("/uploads/")
  )
  await Promise.allSettled(
    list.map((p) => {
      const full = resolve(UPLOADS_ROOT, p.replace(/^\/uploads\//, ""))
      if (!full.startsWith(UPLOADS_ROOT + sep)) return Promise.resolve()
      return unlink(full)
    })
  )
}
