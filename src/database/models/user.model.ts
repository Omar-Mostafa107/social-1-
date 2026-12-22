import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose"
import { GenderEnum, type GenderEnumType } from "../../common/enums/gender.enum.js"
import { RoleEnum, type RoleEnumType } from "../../common/enums/role.enum.js"
import { ProviderEnum, type ProviderEnumType } from "../../common/enums/provider.enum.js"

export interface IUser {
  _id: Types.ObjectId
  id?: string
  firstName: string
  lastName: string
  email: string
  gender: GenderEnumType
  password?: string
  phone?: string
  role: RoleEnumType
  provider: ProviderEnumType
  image?: string
  confirmEmail?: Date
  changeCredenitalsAt?: Date
  userName?: string
  createdAt?: Date
  updatedAt?: Date
}

export type UserDocument = HydratedDocument<IUser>

const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      maxLength: 50,
      minLength: 2,
      required: true
    },
    lastName: {
      type: String,
      maxLength: 50,
      minLength: 2,
      required: true
    },
    email: {
      type: String,
      maxLength: 50,
      minLength: 2,
      required: true,
      unique: true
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
    confirmEmail: Date,
    changeCredenitalsAt: Date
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
    },
    autoIndex: true
  }
)

userSchema
  .virtual("userName")
  .set(function (this: UserDocument, value: string) {
    const [firstName, lastName] = value.split(" ")
    this.firstName = firstName
    this.lastName = lastName
  })
  .get(function (this: UserDocument) {
    return `${this.firstName} ${this.lastName}`
  })

export const userModel: Model<IUser> = mongoose.model<IUser>("User", userSchema)
