import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { baseOptions } from "./schemaOptions.js"

export interface IFollow {
  _id: Types.ObjectId
  follower: Types.ObjectId
  following: Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}

export type FollowDocument = HydratedDocument<IFollow>

const followSchema = new Schema<IFollow>(
  {
    follower: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    following: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  baseOptions
)

followSchema.index({ follower: 1, following: 1 }, { unique: true })
followSchema.index({ following: 1, createdAt: -1 })
followSchema.index({ follower: 1, createdAt: -1 })

export const followModel: Model<IFollow> = mongoose.model<IFollow>("Follow", followSchema)
