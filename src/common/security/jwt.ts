import jwt, { type SignOptions } from "jsonwebtoken"
import crypto from "node:crypto"
import configService from "../../config/config.service.js"
import { tokenTypeEnum, type TokenTypeEnumType } from "../enums/tokenType.enum.js"
import { RoleEnum, type RoleEnumType } from "../enums/role.enum.js"
import { get } from "../service/cache.service.js"
import { UnauthorizedException } from "../utils/exceptions.js"
import { userRevokeKey } from "../service/cacheKeys.service.js"
import ur from "../../database/repo/user.repo.js"
import type { AuthJwtPayload } from "../../types/express.js"

interface RoleSecrets {
  access: string
  refresh: string
}

interface CreateTokensParams {
  payload?: Record<string, unknown>
  options?: SignOptions
  role?: RoleEnumType | number
}

interface CreateTokenParams {
  payload?: Record<string, unknown>
  options?: SignOptions
  secret?: string
  role?: RoleEnumType | number
}

interface VerifyTokenParams {
  token: string
  tokenType?: TokenTypeEnumType
}

export const createTokens = ({
  payload = {},
  options = {},
  role = RoleEnum.user
}: CreateTokensParams): { accessToken: string; refreshToken: string } => {
  const secrets = getRoleSecret(role)
  const jwtid = crypto.randomBytes(10).toString("hex")

  const accessToken = createToken({
    role,
    payload,
    options: {
      ...options,
      expiresIn: configService.JWT_ACCESS_EXP,
      jwtid
    },
    secret: secrets.access
  })

  const refreshToken = createToken({
    role,
    payload,
    options: {
      ...options,
      expiresIn: configService.JWT_REFRESH_EXP as SignOptions["expiresIn"],
      jwtid
    },
    secret: secrets.refresh
  })

  return { accessToken, refreshToken }
}

const getSecret = ({
  tokenType = tokenTypeEnum.ACCESS,
  role = RoleEnum.user
}: {
  tokenType?: TokenTypeEnumType
  role?: RoleEnumType | number | string
}): string => {
  const secrets = getRoleSecret(Number(role))
  return tokenType === tokenTypeEnum.REFRESH ? secrets.refresh : secrets.access
}

const getRoleSecret = (role: RoleEnumType | number): RoleSecrets => {
  switch (role) {
    case RoleEnum.admin:
      return {
        access: configService.JWT_ACCESS_ADMIN_SECRET,
        refresh: configService.JWT_REFRESH_ADMIN_SECRET
      }
    default:
      return {
        access: configService.JWT_ACCESS_USER_SECRET,
        refresh: configService.JWT_REFRESH_USER_SECRET
      }
  }
}

export const createToken = ({
  payload = {},
  options = {},
  secret = configService.JWT_ACCESS_USER_SECRET
}: CreateTokenParams): string => {
  return jwt.sign(payload, secret, options)
}

export const verifyToken = async ({
  token,
  tokenType = tokenTypeEnum.ACCESS
}: VerifyTokenParams): Promise<AuthJwtPayload> => {
  const decoded = jwt.decode(token) as AuthJwtPayload | null
  if (!decoded || !decoded.sub || !Array.isArray(decoded.aud)) {
    UnauthorizedException("invalid token")
  }
  const { aud, sub, jti, iat } = decoded

  if (jti) {
    const isRevoked = await get({ key: userRevokeKey({ userId: sub, jti }) })
    if (isRevoked) {
      UnauthorizedException("This token is revoked")
    }
  }

  const user = await ur.findById({
    id: sub,
    projection: { changeCredenitalsAt: 1 }
  })

  if (!user) {
    UnauthorizedException("user not exists")
  }

  const changeCredenitalsAt = Math.ceil((user.changeCredenitalsAt?.getTime() ?? 0) / 1000) || 0

  if (iat !== undefined && changeCredenitalsAt > iat) {
    UnauthorizedException("This token is revoked")
  }

  try {
    return jwt.verify(
      token,
      getSecret({ tokenType, role: aud[0] })
    ) as AuthJwtPayload
  } catch (e) {
    const message = e instanceof Error ? e.message : "invalid token"
    UnauthorizedException(message)
  }
}
