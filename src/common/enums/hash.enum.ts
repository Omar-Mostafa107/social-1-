export const HashEnum = Object.freeze({
  bcrypt: 0,
  argon: 1
} as const)

export type HashEnumType = (typeof HashEnum)[keyof typeof HashEnum]
