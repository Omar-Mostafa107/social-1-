import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { PrivacyEnum, type PrivacyEnumType } from "../../common/enums/privacy.enum.js"
import { baseOptions } from "./schemaOptions.js"

export interface IPost {
  _id: Types.ObjectId
  author: Types.ObjectId
  content?: string
  attachments: string[]
  privacy: PrivacyEnumType
  likesCount: number
  commentsCount: number
  editedAt?: Date
  createdAt?: Date
  updatedAt?: Date
}

export type PostDocument = HydratedDocument<IPost>

const postSchema = new Schema<IPost>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    content: {
      type: String,
      trim: true,
      maxLength: 5000,
      required: function (this: IPost) {
        return !this.attachments?.length
      }
    },
    attachments: {
      type: [String],
      default: [],
      validate: {
        validator: (value: string[]) => value.length <= 5,
        message: "max 5 attachments"
      }
    },
    privacy: {
      type: Number,
      enum: Object.values(PrivacyEnum),
      default: PrivacyEnum.public
    },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    editedAt: Date
  },
  baseOptions
)

postSchema.index({ author: 1, createdAt: -1 })
postSchema.index({ privacy: 1, createdAt: -1 })

export const postModel: Model<IPost> = mongoose.model<IPost>("Post", postSchema)
