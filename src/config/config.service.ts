import { config } from "dotenv"
import { resolve } from "node:path"

const envName = process.env.NODE_ENV || "development"
config({
  path: resolve(`${envName}.env`),
  quiet: true
})

const list = (value = ""): string[] => value.split(",").map((item) => item.trim()).filter(Boolean)

export interface AppConfig {
  port: number
  APP_NAME: string
  TRUST_PROXY: number
  RATE_LIMIT_MAX: number
  AUTH_RATE_LIMIT_MAX: number
  DB_URI: string
  SALT: number
  ENC_KEY: string
  ENC_IV_LENGTH: number
  ENC_ALGO: string
  JWT_ISSUER: string
  JWT_ACCESS_ADMIN_SECRET: string
  JWT_REFRESH_ADMIN_SECRET: string
  JWT_ACCESS_USER_SECRET: string
  JWT_REFRESH_USER_SECRET: string
  JWT_ACCESS_EXP: number
  JWT_REFRESH_EXP: string
  GOOGLE_CLIENT_ID: string[]
  REDIS_URI: string
  EMAIL_USER: string
  EMAIL_PASS: string
  ORIGINS: string[]
}

const configService: AppConfig = {
  port: Number(process.env.PORT) || 3000,
  APP_NAME: process.env.APP_NAME || "Social Media",
  TRUST_PROXY: Number(process.env.TRUST_PROXY) || 0,
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 120,
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  DB_URI: process.env.DB_URI ?? "",
  SALT: Number(process.env.SALT) || 10,
  ENC_KEY: process.env.ENC_KEY ?? "",
  ENC_IV_LENGTH: Number(process.env.ENC_IV_LENGTH) || 16,
  ENC_ALGO: process.env.ENC_ALGO ?? "aes-256-cbc",
  JWT_ISSUER: "social-media",
  JWT_ACCESS_ADMIN_SECRET: process.env.JWT_ACCESS_ADMIN_SECRET ?? "",
  JWT_REFRESH_ADMIN_SECRET: process.env.JWT_REFRESH_ADMIN_SECRET ?? "",
  JWT_ACCESS_USER_SECRET: process.env.JWT_ACCESS_USER_SECRET ?? "",
  JWT_REFRESH_USER_SECRET: process.env.JWT_REFRESH_USER_SECRET ?? "",
  JWT_ACCESS_EXP: Number(process.env.JWT_ACCESS_EXP) || 3600,
  JWT_REFRESH_EXP: process.env.JWT_REFRESH_EXP ?? "7d",
  GOOGLE_CLIENT_ID: list(process.env.GOOGLE_CLIENT_ID),
  REDIS_URI: process.env.REDIS_URI ?? "",
  EMAIL_USER: process.env.EMAIL_USER ?? "",
  EMAIL_PASS: process.env.EMAIL_PASS ?? "",
  ORIGINS: list(process.env.ORIGINS)
}

export default configService
