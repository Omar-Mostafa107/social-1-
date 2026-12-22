export const FilterTypeEnum = Object.freeze({
  SEND: 0,
  RECEIVE: 1,
  ALL: 3
} as const)

export type FilterTypeEnumType = (typeof FilterTypeEnum)[keyof typeof FilterTypeEnum]
