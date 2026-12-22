import type { ErrorRequestHandler } from "express"
import { ZodError } from "zod"

interface HttpError extends Error {
  cause?: number
}

export const errorHandler: ErrorRequestHandler = (err: HttpError, _req, res, _next) => {
  let message: unknown = err.message || "internal server error"
  if (err instanceof ZodError) {
    try {
      message = JSON.parse(err.message)
    } catch {
      message = err.message
    }
  }
  const status = typeof err.cause === "number" ? err.cause : 500
  res.status(status).json({
    message,
    ...(process.env.NODE_ENV === "production" ? {} : { stack: err.stack })
  })
}
