import { NotFoundException } from "../../common/utils/exceptions.js"
import ur from "../../database/repo/user.repo.js"
import type { IUser } from "../../database/models/user.model.js"
import type { RequestUser } from "../../types/express.js"

export const updateUser = async (userData: RequestUser, data: Partial<IUser>) => {
  const user = await ur.findByIdAndUpdate({ id: userData._id, update: data })
  return user
}

export const getUserProfile = async (userId: string) => {
  const user = await ur.findById({
    id: userId,
    projection: {
      password: 0,
      __v: 0,
      updatedAt: 0,
      createdAt: 0,
      role: 0,
      provider: 0
    }
  })
  if (!user) NotFoundException("user not found")

  return user
}
