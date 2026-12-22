import { Router, type RequestHandler } from "express"
import * as ms from "./message.service.js"
import {
  auth,
  fileTypes,
  multerMiddleWare,
  processFiles,
  response,
  tokenTypeEnum,
  validation
} from "../../common/index.js"
import {
  createMessageSchema,
  deleteMessagesSchema,
  getMessagesSchema
} from "./message.validation.js"
import { authLogic } from "../../common/middleware/authentcation.js"

export const messageController = Router({
  caseSensitive: true,
  strict: true,
  mergeParams: true
})

const optionalAuth: RequestHandler = async (req, _res, next) => {
  if (req?.headers?.authorization) {
    const [prefix, token] = req.headers.authorization.split(" ")
    const { user, payload } = await authLogic(prefix, token, tokenTypeEnum.ACCESS)
    req.user = user
    req.payload = payload
  }
  next()
}

messageController.post(
  "/",
  optionalAuth,
  multerMiddleWare({
    storageFolder: "message",
    types: fileTypes.image
  }).array("attachments"),
  processFiles({
    storageFolder: "message",
    types: fileTypes.image
  }),
  validation(createMessageSchema),
  async (req, res) => {
    const data = await ms.createMessage(
      req.validate!.body as any,
      req.validate!.files as Express.Multer.File[] | undefined,
      req.user
    )
    response({
      res,
      message: "Message created",
      data
    })
  }
)

messageController.get(
  "/gteMessages",
  auth({ tokenType: tokenTypeEnum.ACCESS }),
  validation(getMessagesSchema),
  async (req, res) => {
    const data = await ms.getAllMessages(req.user!, req.validate!.query as any)
    response({
      res,
      message: "Data fetched",
      data
    })
  }
)

messageController.delete(
  "/:messageId",
  auth({ tokenType: tokenTypeEnum.ACCESS }),
  validation(deleteMessagesSchema),
  async (req, res) => {
    const data = await ms.deleteMessage(req.user!, req.validate!.params as any)
    response({
      res,
      message: "Data deleted",
      data
    })
  }
)
