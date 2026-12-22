export const RoleEnum = Object.freeze({
  admin: 0,
  user: 1
} as const)

export type RoleEnumType = (typeof RoleEnum)[keyof typeof RoleEnum]
