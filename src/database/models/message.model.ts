import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"

export interface IMessage {
  _id: Types.ObjectId
  receiverId: Types.ObjectId
  senderId?: Types.ObjectId
  attachments: string[]
  content?: string
  createdAt?: Date
  updatedAt?: Date
}

export type MessageDocument = HydratedDocument<IMessage>

const messageSchema = new Schema<IMessage>(
  {
    receiverId: {
      type: Schema.Types.ObjectId,
      required: true
    },
    senderId: {
      type: Schema.Types.ObjectId
    },
    attachments: {
      type: [String],
      default: []
    },
    content: {
      type: String,
      minLength: 5,
      maxLength: 5000,
      required: function (this: IMessage) {
        return (this.attachments?.length ?? 0) < 1
      }
    }
  },
  {
    timestamps: true,
    strict: true,
    strictQuery: true,
    toJSON: {
      virtuals: true
    },
    toObject: {
      virtuals: true
    }
  }
)

export const messageModel: Model<IMessage> = mongoose.model<IMessage>("message", messageSchema)
