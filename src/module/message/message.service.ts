import { Types } from "mongoose"
import { FilterTypeEnum, NotFoundException, type FilterTypeEnumType } from "../../common/index.js"
import { userRepo, messageRepo } from "../../database/repo/index.js"
import type { RequestUser } from "../../types/express.js"

interface CreateMessageBody {
  receiverId: string
  content?: string
}

interface GetAllMessagesQuery {
  limit: number
  page: number
  type: FilterTypeEnumType
}

export const createMessage = async (
  { receiverId, content }: CreateMessageBody,
  attachments?: Express.Multer.File[],
  user?: RequestUser
) => {
  const receiver = await userRepo.findById({
    id: receiverId
  })
  if (!receiver) {
    NotFoundException("receiver not found")
  }

  const message = await messageRepo.create({
    data: {
      receiverId: new Types.ObjectId(receiverId),
      ...(content ? { content } : {}),
      ...(user?._id ? { senderId: user._id } : {}),
      ...(attachments && attachments.length > 0
        ? { attachments: attachments.map((att) => att.path) }
        : {})
    }
  })
  return message
}

export const getAllMessages = async (
  user: RequestUser,
  { limit, page, type: filterType }: GetAllMessagesQuery
) => {
  let filter: Record<string, unknown> = {}
  switch (filterType) {
    case FilterTypeEnum.SEND:
      filter = { senderId: user._id }
      break
    case FilterTypeEnum.RECEIVE:
      filter = { receiverId: user._id }
      break
    case FilterTypeEnum.ALL:
      filter = {
        $or: [{ senderId: user._id }, { receiverId: user._id }]
      }
      break
    default:
      break
  }
  const messages = await messageRepo.pagination({
    filter,
    page,
    limit
  })

  return messages
}

export const deleteMessage = async (
  user: RequestUser,
  { messageId }: { messageId: string }
) => {
  const message = await messageRepo.findOneAndDelete({
    filter: {
      _id: messageId,
      receiverId: user._id
    }
  })
  if (!message) NotFoundException("message not founded")

  return message
}
