interface UserIdParam {
  userId: string
}

interface UserRevokeParam extends UserIdParam {
  jti: string
}

interface UserSubjectParam extends UserIdParam {
  subject: string
}

export const userKeyBase = ({ userId }: UserIdParam): string => {
  return `user::${userId}`
}

export const userRevokeKey = ({ userId, jti }: UserRevokeParam): string => {
  return `${userKeyBase({ userId })}::revoke::${jti}`
}

export const userOtpKey = ({ userId }: UserIdParam): string => {
  return `${userKeyBase({ userId })}::otp`
}

export const userSubjectedOtpKey = ({ userId, subject }: UserSubjectParam): string => {
  return `${userOtpKey({ userId })}::${subject}`
}

export const userOtpTrailsKey = ({ userId, subject }: UserSubjectParam): string => {
  return `${userSubjectedOtpKey({ userId, subject })}::trails`
}

export const userWrongOtpTrailsKey = ({ userId, subject }: UserSubjectParam): string => {
  return `${userOtpTrailsKey({ userId, subject })}::wrong`
}

export const userBlockKey = ({ userId, subject }: UserSubjectParam): string => {
  return `${userSubjectedOtpKey({ userId, subject })}::block`
}
