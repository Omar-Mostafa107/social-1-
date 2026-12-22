import type { Response } from "express"

interface ResponseParams<T = unknown> {
  res: Response
  status?: number
  data?: T
  message?: string
}

export const response = <T = unknown>({
  res,
  status = 200,
  data = {} as T,
  message = "done"
}: ResponseParams<T>): Response => {
  return res.status(status).json({
    message,
    data
  })
}
