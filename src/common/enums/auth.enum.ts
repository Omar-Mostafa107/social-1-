export const authEnum = Object.freeze({
  Bearer: "Bearer",
  basic: "Basic"
} as const)

export type AuthEnumType = (typeof authEnum)[keyof typeof authEnum]
