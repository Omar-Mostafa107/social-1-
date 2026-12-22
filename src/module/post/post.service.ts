import type { PopulateOptions, Types } from "mongoose"
import { NotFoundException, BadRequestException } from "../../common/utils/exceptions.js"
import { PrivacyEnum, type PrivacyEnumType } from "../../common/enums/privacy.enum.js"
import { RoleEnum } from "../../common/enums/role.enum.js"
import { removeFiles } from "../../common/utils/files.js"
import { commentRepo, followRepo, likeRepo, postRepo, userRepo } from "../../database/repo/index.js"
import type { IPost, PostDocument } from "../../database/models/post.model.js"
import type { RequestUser } from "../../types/express.js"

const authorPopulate: PopulateOptions = {
  path: "author",
  select: "firstName lastName username image"
}

const idOf = (value: unknown): string => {
  if (value && typeof value === "object" && "_id" in value) {
    return String((value as { _id: unknown })._id)
  }
  return String(value)
}

const isAdmin = (viewer?: RequestUser): boolean => viewer?.role === RoleEnum.admin

const visibleLevels = async (
  viewer: RequestUser | undefined,
  authorId: Types.ObjectId | string
): Promise<PrivacyEnumType[]> => {
  if (isAdmin(viewer) || (viewer && idOf(viewer._id) === idOf(authorId))) {
    return Object.values(PrivacyEnum)
  }
  if (viewer) {
    const follows = await followRepo.exists({
      filter: { follower: viewer._id, following: authorId }
    })
    if (follows) return [PrivacyEnum.public, PrivacyEnum.followers]
  }
  return [PrivacyEnum.public]
}

export const getViewablePost = async (
  viewer: RequestUser | undefined,
  postId: string,
  { populate }: { populate?: PopulateOptions } = {}
): Promise<PostDocument> => {
  const post = await postRepo.findById({ id: postId, populate })
  if (!post) NotFoundException("post not found")

  const levels = await visibleLevels(viewer, post.author)
  if (!levels.includes(post.privacy)) NotFoundException("post not found")
  return post
}

const withViewerState = async (posts: Array<PostDocument | IPost>, viewer?: RequestUser) => {
  const list = posts.map((p) => ("toJSON" in p && typeof p.toJSON === "function" ? p.toJSON() : p))
  if (!viewer || list.length === 0) return list.map((p) => ({ ...p, isLiked: false }))

  const likes = await likeRepo.find({
    filter: { user: viewer._id, post: { $in: list.map((p) => p._id) } },
    projection: { post: 1 },
    options: { lean: true }
  })
  const liked = new Set(likes.map((l) => String(l.post)))
  return list.map((p) => ({ ...p, isLiked: liked.has(String(p._id)) }))
}

const paginatePosts = async ({
  filter,
  page,
  limit,
  viewer
}: {
  filter: Record<string, unknown>
  page: number
  limit: number
  viewer?: RequestUser
}) => {
  const { result, meta } = await postRepo.pagination({
    filter,
    page,
    limit,
    sort: { createdAt: -1 },
    populate: authorPopulate
  })
  return { result: await withViewerState(result, viewer), meta }
}

export const createPost = async (
  user: RequestUser,
  { content, privacy }: { content?: string; privacy?: PrivacyEnumType },
  attachments?: Express.Multer.File[]
) => {
  const post = await postRepo.create({
    data: {
      author: user._id,
      ...(content ? { content } : {}),
      ...(privacy !== undefined ? { privacy } : {}),
      attachments: attachments?.map((att) => att.path) ?? []
    }
  })
  await userRepo.updateOne({ filter: { _id: user._id }, update: { $inc: { postsCount: 1 } } })
  await post.populate(authorPopulate)
  return { ...post.toJSON(), isLiked: false }
}

export const getPost = async (user: RequestUser | undefined, { postId }: { postId: string }) => {
  const post = await getViewablePost(user, postId, { populate: authorPopulate })
  const [data] = await withViewerState([post], user)
  return data
}

export const getFeed = async (user: RequestUser, { page, limit }: { page: number; limit: number }) => {
  const follows = await followRepo.find({
    filter: { follower: user._id },
    projection: { following: 1 },
    options: { lean: true }
  })
  const followingIds = follows.map((f) => f.following)

  return await paginatePosts({
    filter: {
      $or: [
        { author: user._id },
        {
          author: { $in: followingIds },
          privacy: { $in: [PrivacyEnum.public, PrivacyEnum.followers] }
        }
      ]
    },
    page,
    limit,
    viewer: user
  })
}

export const getExplore = async (
  user: RequestUser | undefined,
  { page, limit }: { page: number; limit: number }
) => {
  return await paginatePosts({
    filter: { privacy: PrivacyEnum.public },
    page,
    limit,
    viewer: user
  })
}

export const getUserPosts = async (
  viewer: RequestUser | undefined,
  { userId }: { userId: string },
  { page, limit }: { page: number; limit: number }
) => {
  const author = await userRepo.findOne({
    filter: { _id: userId, confirmEmail: { $exists: true, $ne: null } },
    projection: { _id: 1 }
  })
  if (!author) NotFoundException("user not found")

  const levels = await visibleLevels(viewer, userId)
  return await paginatePosts({
    filter: { author: userId, privacy: { $in: levels } },
    page,
    limit,
    viewer
  })
}

export const updatePost = async (
  user: RequestUser,
  { postId }: { postId: string },
  { content, privacy }: { content?: string; privacy?: PrivacyEnumType }
) => {
  const post = await postRepo.findOne({ filter: { _id: postId, author: user._id } })
  if (!post) NotFoundException("post not found")

  if (content !== undefined) {
    if (!content && post.attachments.length === 0) BadRequestException("post cant be empty")
    post.content = content || undefined
    post.editedAt = new Date()
  }
  if (privacy !== undefined) post.privacy = privacy

  await post.save()
  await post.populate(authorPopulate)
  const [data] = await withViewerState([post], user)
  return data
}

export const deletePost = async (user: RequestUser, { postId }: { postId: string }) => {
  const filter = isAdmin(user) ? { _id: postId } : { _id: postId, author: user._id }
  const post = await postRepo.findOneAndDelete({ filter })
  if (!post) NotFoundException("post not found")

  await Promise.all([
    commentRepo.deleteMany({ filter: { post: post._id } }),
    likeRepo.deleteMany({ filter: { post: post._id } }),
    userRepo.updateOne({ filter: { _id: post.author }, update: { $inc: { postsCount: -1 } } }),
    removeFiles(post.attachments)
  ])
  return { _id: post._id }
}

export const toggleLike = async (user: RequestUser, { postId }: { postId: string }) => {
  await getViewablePost(user, postId)

  const removed = await likeRepo.deleteOne({ filter: { user: user._id, post: postId } })
  if (removed.deletedCount > 0) {
    const post = await postRepo.findByIdAndUpdate({
      id: postId,
      update: { $inc: { likesCount: -1 } }
    })
    return { liked: false, likesCount: post?.likesCount ?? 0 }
  }

  try {
    await likeRepo.create({
      data: { user: user._id, post: postId as unknown as Types.ObjectId }
    })
  } catch (e) {
    const mongoError = e as { code?: number }
    if (mongoError.code === 11000) {
      const post = await postRepo.findById({ id: postId, projection: { likesCount: 1 } })
      return { liked: true, likesCount: post?.likesCount ?? 0 }
    }
    throw e
  }
  const post = await postRepo.findByIdAndUpdate({
    id: postId,
    update: { $inc: { likesCount: 1 } }
  })
  return { liked: true, likesCount: post?.likesCount ?? 0 }
}

export const getPostLikes = async (
  viewer: RequestUser | undefined,
  { postId }: { postId: string },
  { page, limit }: { page: number; limit: number }
) => {
  await getViewablePost(viewer, postId)
  const { result, meta } = await likeRepo.pagination({
    filter: { post: postId },
    page,
    limit,
    sort: { createdAt: -1 },
    populate: { path: "user", select: "firstName lastName username image" }
  })
  return { result: result.map((l) => l.user), meta }
}
