import { OAuth2Client } from "google-auth-library"
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  TooManyRequests,
  UnauthorizedException,
  emailEventsEnum,
  HashEnum,
  logoutEnum,
  myCompare,
  myHash,
  ProviderEnum,
  type EmailEventsEnumType,
  type GenderEnumType,
  type LogoutEnumType
} from "../../common/index.js"
import { encryption } from "../../common/security/encryption.js"
import { createTokens } from "../../common/security/jwt.js"
import configService from "../../config/config.service.js"
import ur from "../../database/repo/user.repo.js"
import { delByPrefix, get, incrBy, set, ttl } from "../../common/service/cache.service.js"
import {
  userBlockKey,
  userKeyBase,
  userOtpTrailsKey,
  userRevokeKey,
  userSubjectedOtpKey,
  userWrongOtpTrailsKey
} from "../../common/service/cacheKeys.service.js"
import { emailEvents } from "../../common/events/email.events.js"
import type { IUser, UserDocument } from "../../database/models/user.model.js"
import type { AuthJwtPayload, RequestUser } from "../../types/express.js"

const client = new OAuth2Client()

interface SignupInput {
  email: string
  password: string
  phone: string
  userName: string
  gender: GenderEnumType
}

interface LoginInput {
  email: string
  password: string
}

interface CreateAndSendOtpParams {
  user: UserDocument | IUser
  subject: EmailEventsEnumType
  maxTrails?: number
  blockedTtl?: number
}

interface VerifyOtpParams {
  userId: string
  subject: EmailEventsEnumType
  otp: string
}

export const signup = async (data: SignupInput) => {
  const exists = await ur.findOne({
    filter: { email: data.email },
    projection: { email: 1 }
  })

  if (exists) ConflictException("user already exists")
  data.password = await myHash({ plainText: data.password, lib: HashEnum.argon })
  data.phone = encryption(data.phone)
  const user = await ur.create({ data })
  await createAndSendOtp({ user, subject: emailEventsEnum.SIGNUP })

  const { password: _password, ...safeUser } = user.toObject()
  return safeUser
}

const createAndSendOtp = async ({
  user,
  subject,
  maxTrails = 5,
  blockedTtl = 900
}: CreateAndSendOtpParams): Promise<void> => {
  const userId = user._id.toString()

  const blockTtl = await ttl({ key: userBlockKey({ userId, subject }) })
  if (blockTtl > 0) {
    UnauthorizedException(
      `You cant request new OTP , please try again after ${Math.ceil(blockTtl / 60)} minutes`
    )
  }

  const otp = Math.trunc(Math.random() * 10000).toString().padStart(4, "5")
  const userTrails = Number(await get({ key: userOtpTrailsKey({ userId, subject }) })) || 0
  if (userTrails >= maxTrails) {
    await set({
      key: userBlockKey({ userId, subject }),
      value: 1,
      ttl: blockedTtl
    })
    TooManyRequests(
      `Too many requests , try again after ${Math.ceil(blockedTtl / 60)} minutes`
    )
  }

  await set({
    key: userSubjectedOtpKey({ userId, subject }),
    value: otp,
    ttl: 300
  })

  emailEvents.emit(subject, {
    receivers: { to: user.email },
    otp
  })
  await incrBy({ key: userOtpTrailsKey({ userId, subject }) })
}

export const login = async ({ email, password }: LoginInput) => {
  const user = (await ur.findOne({
    filter: { email },
    options: { lean: true }
  })) as IUser | null

  if (!user) NotFoundException("user not found")
  if (!user.confirmEmail) {
    await createAndSendOtp({ user, subject: emailEventsEnum.SIGNUP })
    ForbiddenException("user not confirmed , check your email")
  }
  const matchPassword = await myCompare({
    plainText: password,
    encrypted: user.password ?? "",
    lib: HashEnum.argon
  })
  if (!matchPassword) NotFoundException("user not found")

  const tokens = createTokens({
    options: {
      subject: user.id || user._id.toString(),
      issuer: "saraha-49",
      audience: [String(user.role)]
    },
    role: user.role
  })

  return tokens
}

export const rotateToken = async (user: RequestUser, payload: AuthJwtPayload) => {
  const accessIAT = (payload.iat ?? 0) * 1000
  const accessExpIn = configService.JWT_ACCESS_EXP * 1000
  const accessExpAt = accessExpIn + accessIAT
  const currTime = Date.now()

  if (currTime < accessExpAt) {
    ConflictException("access token still valid")
  }

  const { accessToken, refreshToken } = createTokens({
    options: {
      subject: user.id || user._id.toString(),
      issuer: "saraha-49",
      audience: ["admin", "user"]
    }
  })

  await revokeTokens(payload)

  return {
    accessExpAt,
    currTime,
    accessToken,
    refreshToken
  }
}

export const loginWithGmail = async (data: { idToken: string }) => {
  const ticket = await client.verifyIdToken({
    idToken: data.idToken,
    audience: configService.GOOGLE_CLIENT_ID
  })
  const payload = ticket.getPayload()
  if (!payload) UnauthorizedException("invalid google token")

  const { email, email_verified, picture, name } = payload
  if (!email || !email_verified) UnauthorizedException("this email is not verified")

  let status = 200
  let user = await ur.findOne({ filter: { email } })

  if (!user) {
    user = await ur.create({
      data: {
        email,
        image: picture,
        userName: name,
        provider: ProviderEnum.google
      }
    })
    status = 201
  }

  return {
    tokens: createTokens({
      options: {
        subject: user.id || user._id.toString(),
        issuer: "saraha-49",
        audience: [String(user.role)]
      },
      role: user.role
    }),
    status
  }
}

export const logout = async (
  payload: AuthJwtPayload,
  { action = logoutEnum.DEVICE }: { action?: LogoutEnumType } = {}
) => {
  console.log(action)
  switch (action) {
    case logoutEnum.DEVICE:
      return await revokeTokens(payload)
    default:
      await ur.updateOne({
        filter: { _id: payload.sub },
        update: { changeCredenitalsAt: new Date() }
      })
      await delByPrefix({ prefix: userKeyBase({ userId: payload.sub ?? "" }) })
      return
  }
}

const revokeTokens = async (payload: AuthJwtPayload) => {
  const { exp = 0, jti = "", sub = "" } = payload
  const nowInSec = Math.ceil(Date.now() / 1000)
  const tokenTtl = exp - nowInSec
  await set({
    key: userRevokeKey({ userId: sub, jti }),
    value: jti,
    ttl: tokenTtl
  })
  return { ...payload, nowInSec, ttl: tokenTtl }
}

export const confirmEmail = async ({ email, otp }: { email: string; otp: string }): Promise<void> => {
  const user = await ur.findOne({ filter: { email } })

  if (!user) {
    NotFoundException("user not found")
  }

  const userId = user._id.toString()
  const subject = emailEventsEnum.SIGNUP

  await verifyOTP({ userId, subject, otp })

  user.confirmEmail = new Date()
  await user.save()
  await delByPrefix({ prefix: userSubjectedOtpKey({ userId, subject }) })
}

export const resendOtp = async ({
  email,
  subject
}: {
  email: string
  subject: EmailEventsEnumType
}): Promise<void> => {
  const user = await ur.findOne({
    filter: {
      $and: [
        { email },
        {
          $or: [
            { confirmEmail: { $exists: false } },
            { confirmEmail: { $eq: null } }
          ]
        }
      ]
    }
  })

  if (!user) NotFoundException("user not found or already confirmed")

  const otpExists = await ttl({
    key: userSubjectedOtpKey({ userId: user._id.toString(), subject })
  })
  if (otpExists > 0) ConflictException("Old otp still valid")

  await createAndSendOtp({ user, subject })
}

export const forgetPassword = async ({ email }: { email: string }): Promise<void> => {
  const user = await ur.findOne({
    filter: { email, confirmEmail: { $exists: true } }
  })
  if (!user) {
    NotFoundException("user nor found or not confirmed")
  }

  await createAndSendOtp({
    user,
    subject: emailEventsEnum.FORGET
  })
}

export const verifyForgetPassword = async ({ email, otp }: { email: string; otp: string }) => {
  const user = await ur.findOne({ filter: { email } })
  if (!user) {
    NotFoundException("user nor found")
  }
  const userId = user._id.toString()
  const subject = emailEventsEnum.FORGET
  await verifyOTP({
    userId,
    subject,
    otp
  })

  await set({
    key: userSubjectedOtpKey({ userId, subject }),
    value: otp,
    ttl: 300
  })

  return user
}

export const resetPassword = async ({
  email,
  otp,
  newPassword
}: {
  email: string
  otp: string
  newPassword: string
}) => {
  const user = await verifyForgetPassword({ email, otp })
  user.password = await myHash({ plainText: newPassword })
  await user.save()
  await delByPrefix({
    prefix: userSubjectedOtpKey({
      userId: user._id.toString(),
      subject: emailEventsEnum.FORGET
    })
  })

  return { message: "done" }
}

const verifyOTP = async ({ userId, subject, otp }: VerifyOtpParams): Promise<void> => {
  const blockedUntil = await ttl({ key: userBlockKey({ userId, subject }) })
  if (blockedUntil > 0) {
    UnauthorizedException(`please try again after ${Math.ceil(blockedUntil / 60)} minutes`)
  }

  const wrongOTPTrails = Number(await get({ key: userWrongOtpTrailsKey({ userId, subject }) })) || 0

  if (wrongOTPTrails >= 5) {
    await set({
      key: userBlockKey({ userId, subject }),
      value: 1,
      ttl: 900
    })
    TooManyRequests("Too many requests try again after 15 minutes")
  }

  const stored = await get({
    key: userSubjectedOtpKey({ userId, subject })
  })

  if (stored != otp) {
    await incrBy({
      key: userWrongOtpTrailsKey({ userId, subject })
    })
    BadRequestException("wrong otp")
  }
}
