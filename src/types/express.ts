import type { JwtPayload } from "jsonwebtoken"
import type { UserDocument, IUser } from "../database/models/user.model.js"

export type RequestUser = UserDocument

export interface AuthJwtPayload extends JwtPayload {
  sub?: string
  jti?: string
  iat?: number
  exp?: number
  aud?: string | string[]
}

export type PlainUser = IUser & Record<string, unknown>

declare global {
  namespace Express {
    interface Request {
      user?: RequestUser
      payload?: AuthJwtPayload
      validate?: {
        params?: Record<string, any>
        body?: Record<string, any>
        query?: Record<string, any>
        headers?: Record<string, any>
        file?: Express.Multer.File
        files?: Express.Multer.File[] | Record<string, Express.Multer.File[]>
      }
    }
  }
}

export {}
