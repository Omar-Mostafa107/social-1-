export const GenderEnum = Object.freeze({
  male: 0,
  female: 1
} as const)

export type GenderEnumType = (typeof GenderEnum)[keyof typeof GenderEnum]
