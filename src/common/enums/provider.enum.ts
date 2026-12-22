export const ProviderEnum = Object.freeze({
  system: 0,
  google: 1
} as const)

export type ProviderEnumType = (typeof ProviderEnum)[keyof typeof ProviderEnum]
