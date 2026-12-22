export const PrivacyEnum = Object.freeze({
  public: 0,
  followers: 1,
  private: 2
} as const)

export type PrivacyEnumType = (typeof PrivacyEnum)[keyof typeof PrivacyEnum]
