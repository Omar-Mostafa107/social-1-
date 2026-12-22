import crypto from "node:crypto"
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
import { del, delByPrefix, expire, get, incrBy, set, ttl } from "../../common/service/cache.service.js"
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
  username: string
  fullName: string
  password: string
  phone?: string
  gender?: GenderEnumType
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

const issueTokens = (user: IUser | UserDocument) => {
  return createTokens({
    options: {
      subject: user._id.toString(),
      issuer: configService.JWT_ISSUER,
      audience: [String(user.role)]
    },
    role: user.role
  })
}

const generateUsername = async (email: string): Promise<string> => {
  const base =
    email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, "")
      .slice(0, 20) || "user"
  for (let i = 0; i < 5; i++) {
    const candidate = `${base}${crypto.randomInt(1000, 10000)}`
    const taken = await ur.findOne({ filter: { username: candidate }, projection: { _id: 1 } })
    if (!taken) return candidate
  }
  return `${base}${crypto.randomBytes(4).toString("hex")}`
}

export const signup = async ({
  email,
  username,
  fullName,
  password,
  phone,
  gender
}: SignupInput) => {
  const found = await ur.findOne({
    filter: { $or: [{ email }, { username }] },
    projection: { email: 1, username: 1 }
  })

  if (found) {
    ConflictException(found.email === email ? "user already exists" : "username already taken")
  }

  const user = await ur.create({
    data: {
      email,
      username,
      fullName,
      gender,
      password: await myHash({ plainText: password, lib: HashEnum.argon }),
      ...(phone ? { phone: encryption(phone) } : {})
    }
  })
  await createAndSendOtp({ user, subject: emailEventsEnum.SIGNUP })

  return user.toJSON()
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

  const trailsKey = userOtpTrailsKey({ userId, subject })
  const userTrails = Number(await get({ key: trailsKey })) || 0
  if (userTrails >= maxTrails) {
    await set({
      key: userBlockKey({ userId, subject }),
      value: 1,
      ttl: blockedTtl
    })
    await del({ keys: [trailsKey] })
    TooManyRequests(`Too many requests , try again after ${Math.ceil(blockedTtl / 60)} minutes`)
  }

  const otp = crypto.randomInt(100000, 1000000).toString()
  await set({
    key: userSubjectedOtpKey({ userId, subject }),
    value: otp,
    ttl: 300
  })

  emailEvents.emit(subject, {
    receivers: { to: user.email },
    otp
  })
  const count = await incrBy({ key: trailsKey })
  if (count === 1) await expire({ key: trailsKey, ttl: 3600 })
}

export const login = async ({ email, password }: LoginInput) => {
  const user = (await ur.findOne({
    filter: { email },
    options: { lean: true }
  })) as IUser | null

  if (!user) NotFoundException("user not found")
  if (user.provider !== ProviderEnum.system) ForbiddenException("this account uses google login")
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

  return issueTokens(user)
}

export const rotateToken = async (user: RequestUser, payload: AuthJwtPayload) => {
  const accessExpAt = (payload.iat ?? 0) * 1000 + configService.JWT_ACCESS_EXP * 1000

  if (Date.now() < accessExpAt) {
    ConflictException("access token still valid")
  }

  const tokens = issueTokens(user)

  await revokeTokens(payload)

  return tokens
}

export const loginWithGmail = async (data: { idToken: string }) => {
  const ticket = await client.verifyIdToken({
    idToken: data.idToken,
    audience: configService.GOOGLE_CLIENT_ID
  })
  const payload = ticket.getPayload()
  if (!payload) UnauthorizedException("invalid google token")

  let { email } = payload
  const { email_verified, picture, name } = payload
  if (!email || !email_verified) UnauthorizedException("this email is not verified")
  email = email.toLowerCase()
  let status = 200
  let user = await ur.findOne({ filter: { email } })

  if (!user) {
    user = await ur.create({
      data: {
        email,
        image: picture,
        fullName: name || email.split("@")[0],
        username: await generateUsername(email),
        provider: ProviderEnum.google,
        confirmEmail: new Date()
      }
    })
    status = 201
  }

  return {
    tokens: issueTokens(user),
    status
  }
}

export const logout = async (
  payload: AuthJwtPayload,
  { action = logoutEnum.DEVICE }: { action?: LogoutEnumType } = {}
) => {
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
  if (tokenTtl > 0) {
    await set({
      key: userRevokeKey({ userId: sub, jti }),
      value: jti,
      ttl: tokenTtl
    })
  }
  return { ...payload, nowInSec, ttl: tokenTtl }
}

export const confirmEmail = async ({ email, otp }: { email: string; otp: string }): Promise<void> => {
  const user = await ur.findOne({ filter: { email } })

  if (!user) {
    NotFoundException("user not found")
  }
  if (user.confirmEmail) {
    ConflictException("email already confirmed")
  }

  const userId = user._id.toString()
  const subject = emailEventsEnum.SIGNUP

  await verifyOTP({ userId, subject, otp })

  user.confirmEmail = new Date()
  await user.save()
  await delByPrefix({ prefix: userSubjectedOtpKey({ userId, subject }) })
}

export const resendOtp = async ({ email }: { email: string }): Promise<void> => {
  const subject = emailEventsEnum.SIGNUP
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
    filter: { email, provider: ProviderEnum.system, confirmEmail: { $exists: true, $ne: null } }
  })
  if (!user) {
    NotFoundException("user not found or not confirmed")
  }

  await createAndSendOtp({
    user,
    subject: emailEventsEnum.FORGET
  })
}

const checkForgetPasswordOtp = async ({ email, otp }: { email: string; otp: string }) => {
  const user = await ur.findOne({ filter: { email } })
  if (!user) {
    NotFoundException("user not found")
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

export const verifyForgetPassword = async ({ email, otp }: { email: string; otp: string }) => {
  await checkForgetPasswordOtp({ email, otp })
  return { verified: true }
}

export const resetPassword = async ({
  email,
  otp,
  newPassword
}: {
  email: string
  otp: string
  newPassword: string
}): Promise<void> => {
  const user = await checkForgetPasswordOtp({ email, otp })
  user.password = await myHash({ plainText: newPassword })
  user.changeCredenitalsAt = new Date()
  await user.save()
  await delByPrefix({
    prefix: userSubjectedOtpKey({
      userId: user._id.toString(),
      subject: emailEventsEnum.FORGET
    })
  })
}

const verifyOTP = async ({ userId, subject, otp }: VerifyOtpParams): Promise<void> => {
  const blockedUntil = await ttl({ key: userBlockKey({ userId, subject }) })
  if (blockedUntil > 0) {
    UnauthorizedException(`please try again after ${Math.ceil(blockedUntil / 60)} minutes`)
  }

  const wrongKey = userWrongOtpTrailsKey({ userId, subject })
  const wrongOtpTrails = Number(await get({ key: wrongKey })) || 0

  if (wrongOtpTrails >= 5) {
    await set({
      key: userBlockKey({ userId, subject }),
      value: 1,
      ttl: 900
    })
    await del({ keys: [wrongKey] })
    TooManyRequests("Too many requests try again after 15 minutes")
  }

  const stored = await get({
    key: userSubjectedOtpKey({ userId, subject })
  })

  if (stored === null || String(stored) !== String(otp)) {
    const count = await incrBy({ key: wrongKey })
    if (count === 1) await expire({ key: wrongKey, ttl: 900 })
    BadRequestException(stored === null ? "otp expired or not requested" : "wrong otp")
  }
}
