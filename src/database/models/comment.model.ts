import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { baseOptions } from "./schemaOptions.js"

export interface IComment {
  _id: Types.ObjectId
  post: Types.ObjectId
  author: Types.ObjectId
  parent: Types.ObjectId | null
  content: string
  repliesCount: number
  editedAt?: Date
  createdAt?: Date
  updatedAt?: Date
}

export type CommentDocument = HydratedDocument<IComment>

const commentSchema = new Schema<IComment>(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      default: null
    },
    content: {
      type: String,
      trim: true,
      minLength: 1,
      maxLength: 2000,
      required: true
    },
    repliesCount: { type: Number, default: 0, min: 0 },
    editedAt: Date
  },
  baseOptions
)

commentSchema.index({ post: 1, parent: 1, createdAt: -1 })

export const commentModel: Model<IComment> = mongoose.model<IComment>("Comment", commentSchema)
