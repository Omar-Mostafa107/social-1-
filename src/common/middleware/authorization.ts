import type { RequestHandler } from "express"
import { RoleEnum, type RoleEnumType } from "../enums/role.enum.js"
import { UnauthorizedException } from "../utils/exceptions.js"

export const authorization = (acceptedRoles: RoleEnumType[] = []): RequestHandler => {
  return (req, _res, next) => {
    const role = req.user?.role
    if (role === RoleEnum.admin) return next()
    if (role === undefined || !acceptedRoles.includes(role as RoleEnumType)) {
      UnauthorizedException()
    }
    next()
  }
}
