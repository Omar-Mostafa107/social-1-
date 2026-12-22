export const emailEventsEnum = Object.freeze({
  SIGNUP: "signup",
  FORGET: "forgetPassword"
} as const)

export type EmailEventsEnumType = (typeof emailEventsEnum)[keyof typeof emailEventsEnum]
