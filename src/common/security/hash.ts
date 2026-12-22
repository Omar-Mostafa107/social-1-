import { hash, compare, genSalt } from "bcrypt"
import argon2 from "argon2"
import configService from "../../config/config.service.js"
import { HashEnum, type HashEnumType } from "../enums/index.js"

interface MyHashParams {
  plainText: string
  minor?: "a" | "b"
  lib?: HashEnumType
}

interface MyCompareParams {
  plainText: string
  encrypted: string
  lib?: HashEnumType
}

export const myHash = async ({
  plainText,
  minor = "b",
  lib = HashEnum.argon
}: MyHashParams): Promise<string> => {
  switch (lib) {
    case HashEnum.bcrypt: {
      const salt = await genSalt(configService.SALT, minor)
      return await hash(plainText, salt)
    }
    case HashEnum.argon:
    default:
      return await argon2.hash(plainText)
  }
}

export const myCompare = async ({
  plainText,
  encrypted,
  lib = HashEnum.argon
}: MyCompareParams): Promise<boolean> => {
  switch (lib) {
    case HashEnum.bcrypt:
      return await compare(plainText, encrypted)
    case HashEnum.argon:
    default:
      return await argon2.verify(encrypted, plainText)
  }
}
