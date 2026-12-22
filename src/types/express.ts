import type { JwtPayload } from "jsonwebtoken"
import type { HydratedDocument } from "mongoose"
import type { IUser } from "../database/models/user.model.js"

export type RequestUser = HydratedDocument<IUser> | IUser

export interface AuthJwtPayload extends JwtPayload {
  sub?: string
  jti?: string
  iat?: number
  exp?: number
  aud?: string | string[]
}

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
