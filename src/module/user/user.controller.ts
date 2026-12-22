import { Router } from "express"
import * as us from "./user.service.js"
import { response, RoleEnum, tokenTypeEnum } from "../../common/index.js"
import { auth, authorization, validation } from "../../common/middleware/index.js"
import { userProfileSchema } from "./user.validation.js"
import { fileTypes, multerMiddleWare, processFiles } from "../../common/middleware/multer.js"
import { messageController } from "../message/message.controller.js"

export const userController = Router()

userController.use("/:userId/message", messageController)

userController.get(
  "/profile",
  auth({ tokenType: tokenTypeEnum.ACCESS }),
  async (req, res) => {
    response({
      res,
      data: req.user,
      message: "user fetched"
    })
  }
)

userController.get(
  "/user-profile/:userId",
  validation(userProfileSchema),
  async (req, res) => {
    const user = await us.getUserProfile(req.validate!.params!.userId as string)
    response({
      res,
      data: user,
      message: "user fetched"
    })
  }
)

userController.get(
  "/admin-profile",
  auth({ tokenType: tokenTypeEnum.ACCESS }),
  authorization([RoleEnum.admin]),
  async (req, res) => {
    response({
      res,
      data: req.user,
      message: "user fetched"
    })
  }
)

userController.patch("/update-user", auth({}), async (req, res) => {
  const user = await us.updateUser(req.user!, req.body)
  response({
    res,
    data: user,
    message: "user updated in"
  })
})

userController.post(
  "/image",
  multerMiddleWare({ storageFolder: "users", types: fileTypes.image }).array("image", 5),
  processFiles({ storageFolder: "users", types: fileTypes.image }),
  async (req, res) => {
    console.log({
      file: req.file,
      files: req.files
    })
    response({
      res,
      data: { f: req.files, b: req.body },
      message: "user updated in"
    })
  }
)
