export const tokenTypeEnum = Object.freeze({
  ACCESS: 0,
  REFRESH: 1
} as const)

export type TokenTypeEnumType = (typeof tokenTypeEnum)[keyof typeof tokenTypeEnum]
