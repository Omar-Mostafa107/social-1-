export const logoutEnum = Object.freeze({
  DEVICE: 0,
  ALL: 1
} as const)

export type LogoutEnumType = (typeof logoutEnum)[keyof typeof logoutEnum]
