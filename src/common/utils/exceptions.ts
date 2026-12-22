interface MainExceptionParams {
  message?: string
  cause?: number
}

const mainException = ({
  message = "Internal server error",
  cause = 500
}: MainExceptionParams): never => {
  throw new Error(message, { cause })
}

export const NotFoundException = (message = "Not found"): never => {
  return mainException({
    message,
    cause: 404
  })
}

export const UnauthorizedException = (message?: string): never => {
  return mainException({
    message: message ?? "Unauthorized",
    cause: 401
  })
}

export const ConflictException = (message = "Conflict"): never => {
  return mainException({
    message,
    cause: 409
  })
}

export const ForbiddenException = (message = "Forbidden"): never => {
  return mainException({
    message,
    cause: 403
  })
}

export const BadRequestException = (message = "Bad request"): never => {
  return mainException({
    message,
    cause: 400
  })
}

export const TooManyRequests = (message?: string): never => {
  return mainException({
    message: message || "Too many requests",
    cause: 429
  })
}
