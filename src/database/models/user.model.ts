import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { GenderEnum, type GenderEnumType } from "../../common/enums/gender.enum.js"
import { RoleEnum, type RoleEnumType } from "../../common/enums/role.enum.js"
import { ProviderEnum, type ProviderEnumType } from "../../common/enums/provider.enum.js"
import { baseOptions } from "./schemaOptions.js"

export interface IUser {
  _id: Types.ObjectId
  id?: string
  firstName: string
  lastName: string
  username: string
  email: string
  bio: string
  gender: GenderEnumType
  password?: string
  phone?: string
  role: RoleEnumType
  provider: ProviderEnumType
  image?: string
  coverImage?: string
  followersCount: number
  followingCount: number
  postsCount: number
  confirmEmail?: Date
  changeCredenitalsAt?: Date
  fullName?: string
  createdAt?: Date
  updatedAt?: Date
}

export type UserDocument = HydratedDocument<IUser>

const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      maxLength: 50,
      trim: true,
      required: true
    },
    lastName: {
      type: String,
      maxLength: 50,
      trim: true,
      default: ""
    },
    username: {
      type: String,
      minLength: 3,
      maxLength: 30,
      lowercase: true,
      trim: true,
      required: true,
      unique: true
    },
    email: {
      type: String,
      maxLength: 100,
      minLength: 2,
      lowercase: true,
      trim: true,
      required: true,
      unique: true
    },
    bio: {
      type: String,
      maxLength: 160,
      trim: true,
      default: ""
    },
    gender: {
      type: Number,
      enum: Object.values(GenderEnum),
      default: GenderEnum.male
    },
    password: {
      type: String,
      required: function (this: IUser) {
        return this.provider === ProviderEnum.system
      }
    },
    phone: {
      type: String
    },
    role: {
      type: Number,
      enum: Object.values(RoleEnum),
      default: RoleEnum.user
    },
    provider: {
      type: Number,
      enum: Object.values(ProviderEnum),
      default: ProviderEnum.system
    },
    image: String,
    coverImage: String,
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    postsCount: { type: Number, default: 0, min: 0 },
    confirmEmail: Date,
    changeCredenitalsAt: Date
  },
  {
    ...baseOptions,
    autoIndex: true,
    toJSON: {
      virtuals: true,
      transform: (_doc: unknown, ret: Record<string, any>) => {
        delete ret.password
        delete ret.__v
        delete ret.id
        delete ret.changeCredenitalsAt
        return ret
      }
    }
  }
)

userSchema
  .virtual("fullName")
  .set(function (this: UserDocument, value: string) {
    const [firstName, ...rest] = value.trim().split(/\s+/)
    this.firstName = firstName
    this.lastName = rest.join(" ")
  })
  .get(function (this: UserDocument) {
    return `${this.firstName} ${this.lastName}`.trim()
  })

export const userModel: Model<IUser> = mongoose.model<IUser>("User", userSchema)
