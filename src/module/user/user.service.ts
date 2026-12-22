import type { ProjectionType, Types } from "mongoose"
import {
  BadRequestException,
  ConflictException,
  NotFoundException
} from "../../common/utils/exceptions.js"
import { decryption, encryption } from "../../common/security/encryption.js"
import { removeFiles } from "../../common/utils/files.js"
import { followRepo, userRepo } from "../../database/repo/index.js"
import type { IUser } from "../../database/models/user.model.js"
import type { RequestUser } from "../../types/express.js"

const confirmedUser = { confirmEmail: { $exists: true, $ne: null } }

const publicProjection: ProjectionType<IUser> = {
  firstName: 1,
  lastName: 1,
  username: 1,
  bio: 1,
  image: 1,
  coverImage: 1,
  followersCount: 1,
  followingCount: 1,
  postsCount: 1,
  createdAt: 1
}

const findConfirmedUser = async (
  userId: string,
  projection: ProjectionType<IUser> = { _id: 1 }
) => {
  const user = await userRepo.findOne({ filter: { _id: userId, ...confirmedUser }, projection })
  if (!user) NotFoundException("user not found")
  return user
}

export const getMyProfile = async (user: RequestUser) => {
  const data = user.toJSON() as Record<string, unknown>
  if (user.phone) data.phone = decryption(user.phone)
  return data
}

export const getUserProfile = async (userId: string, viewer?: RequestUser) => {
  const user = await findConfirmedUser(userId, publicProjection)
  const data = user.toJSON() as Record<string, unknown>

  if (!viewer) return data

  const isMe = viewer._id.equals(user._id)
  data.isMe = isMe
  if (!isMe) {
    const [isFollowing, isFollowedBy] = await Promise.all([
      followRepo.exists({ filter: { follower: viewer._id, following: user._id } }),
      followRepo.exists({ filter: { follower: user._id, following: viewer._id } })
    ])
    data.isFollowing = Boolean(isFollowing)
    data.isFollowedBy = Boolean(isFollowedBy)
  }
  return data
}

export const updateUser = async (user: RequestUser, data: Partial<IUser>) => {
  const update: Record<string, unknown> = { ...data }

  if (typeof update.fullName === "string") {
    const [firstName, ...rest] = update.fullName.split(/\s+/)
    update.firstName = firstName
    update.lastName = rest.join(" ")
    delete update.fullName
  }
  if (typeof update.phone === "string") {
    update.phone = encryption(update.phone)
  }

  const updated = await userRepo.findByIdAndUpdate({
    id: user._id,
    update,
    options: { runValidators: true }
  })
  if (!updated) NotFoundException("user not found")
  return await getMyProfile(updated)
}

export const updateImage = async (
  user: RequestUser,
  field: "image" | "coverImage",
  file?: Express.Multer.File
) => {
  if (!file) BadRequestException("image is required")
  const old = user[field]
  const updated = await userRepo.findByIdAndUpdate({
    id: user._id,
    update: { [field]: file.path }
  })
  if (!updated) NotFoundException("user not found")
  await removeFiles([old])
  return await getMyProfile(updated)
}

export const searchUsers = async ({
  q,
  page,
  limit
}: {
  q: string
  page: number
  limit: number
}) => {
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
  return await userRepo.pagination({
    filter: {
      ...confirmedUser,
      $or: [{ username: regex }, { firstName: regex }, { lastName: regex }]
    },
    projection: publicProjection,
    page,
    limit,
    sort: { followersCount: -1, createdAt: -1 }
  })
}

export const follow = async (user: RequestUser, { userId }: { userId: string }) => {
  if (user._id.equals(userId)) BadRequestException("you cant follow yourself")
  await findConfirmedUser(userId)

  try {
    await followRepo.create({
      data: {
        follower: user._id,
        following: userId as unknown as Types.ObjectId
      }
    })
  } catch (e) {
    const mongoError = e as { code?: number }
    if (mongoError.code === 11000) ConflictException("you already follow this user")
    throw e
  }

  await Promise.all([
    userRepo.updateOne({ filter: { _id: user._id }, update: { $inc: { followingCount: 1 } } }),
    userRepo.updateOne({ filter: { _id: userId }, update: { $inc: { followersCount: 1 } } })
  ])
  return { following: true }
}

export const unfollow = async (user: RequestUser, { userId }: { userId: string }) => {
  const removed = await followRepo.deleteOne({ filter: { follower: user._id, following: userId } })
  if (removed.deletedCount === 0) NotFoundException("you dont follow this user")

  await Promise.all([
    userRepo.updateOne({ filter: { _id: user._id }, update: { $inc: { followingCount: -1 } } }),
    userRepo.updateOne({ filter: { _id: userId }, update: { $inc: { followersCount: -1 } } })
  ])
  return { following: false }
}

const userCard = { select: "firstName lastName username image" }

export const getFollowers = async (
  { userId }: { userId: string },
  { page, limit }: { page: number; limit: number }
) => {
  await findConfirmedUser(userId)
  const { result, meta } = await followRepo.pagination({
    filter: { following: userId },
    page,
    limit,
    sort: { createdAt: -1 },
    populate: { ...userCard, path: "follower" }
  })
  return { result: result.map((f) => f.follower), meta }
}

export const getFollowing = async (
  { userId }: { userId: string },
  { page, limit }: { page: number; limit: number }
) => {
  await findConfirmedUser(userId)
  const { result, meta } = await followRepo.pagination({
    filter: { follower: userId },
    page,
    limit,
    sort: { createdAt: -1 },
    populate: { ...userCard, path: "following" }
  })
  return { result: result.map((f) => f.following), meta }
}
