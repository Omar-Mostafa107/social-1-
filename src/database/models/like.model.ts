import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { baseOptions } from "./schemaOptions.js"

export interface ILike {
  _id: Types.ObjectId
  user: Types.ObjectId
  post: Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}

export type LikeDocument = HydratedDocument<ILike>

const likeSchema = new Schema<ILike>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true
    }
  },
  baseOptions
)

likeSchema.index({ user: 1, post: 1 }, { unique: true })
likeSchema.index({ post: 1, createdAt: -1 })

export const likeModel: Model<ILike> = mongoose.model<ILike>("Like", likeSchema)
