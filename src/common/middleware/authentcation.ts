import type { RequestHandler } from "express"
import ur from "../../database/repo/user.repo.js"
import { authEnum, tokenTypeEnum, type TokenTypeEnumType } from "../enums/index.js"
import { myCompare } from "../security/hash.js"
import { verifyToken } from "../security/jwt.js"
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException
} from "../utils/exceptions.js"
import type { AuthJwtPayload, RequestUser } from "../../types/express.js"

interface AuthMiddlewareParams {
  tokenType?: TokenTypeEnumType
}

interface AuthLogicResult {
  user: RequestUser
  payload?: AuthJwtPayload
}

export const auth = ({ tokenType = tokenTypeEnum.ACCESS }: AuthMiddlewareParams = {}): RequestHandler => {
  return async (req, _res, next) => {
    if (!req?.headers?.authorization) {
      UnauthorizedException("not allowed")
    }
    const [prefix, token] = req.headers.authorization.split(" ")
    if (!token) {
      BadRequestException("token not provided")
    }

    const { user, payload } = await authLogic(prefix, token, tokenType)
    req.user = user
    req.payload = payload
    next()
  }
}

export const optionalAuth = ({
  tokenType = tokenTypeEnum.ACCESS
}: AuthMiddlewareParams = {}): RequestHandler => {
  return async (req, res, next) => {
    if (!req?.headers?.authorization) return next()
    return auth({ tokenType })(req, res, next)
  }
}

export const authLogic = async (
  prefix: string,
  token: string,
  tokenType: TokenTypeEnumType
): Promise<AuthLogicResult> => {
  switch (prefix) {
    case authEnum.basic: {
      const data = Buffer.from(token, "base64").toString()
      const [email, password] = data.split(":")
      const user = await ur.findOne({ filter: { email } })

      if (!user || !user.password) {
        NotFoundException("user not found")
      }

      const correctPassword = await myCompare({
        plainText: password,
        encrypted: user.password
      })

      if (!correctPassword) {
        NotFoundException("user not found")
      }
      return { user }
    }

    case authEnum.Bearer: {
      const payload = await verifyToken({
        token,
        tokenType
      })
      const userExists = await ur.findById({
        id: payload.sub ?? "",
        projection: { password: 0 }
      })
      if (!userExists) {
        NotFoundException("user not exists")
      }
      return { user: userExists, payload }
    }

    default:
      BadRequestException("Invalid auth method")
  }
}
