import { Router } from "express"
import * as authService from "./auth.service.js"
import { response, tokenTypeEnum, validation, auth } from "../../common/index.js"
import { loginSchema, signupSchema } from "./auth.validation.js"

export const authController = Router()

authController.post("/signup", validation(signupSchema), async (req, res) => {
  console.log(req.validate)
  const user = await authService.signup(req.validate!.body as any)
  response({
    res,
    data: user,
    status: 201,
    message: "user created"
  })
})

authController.post("/login", validation(loginSchema), async (req, res) => {
  const user = await authService.login(req.validate!.body as any)
  response({
    res,
    data: user,
    message: "user logged in"
  })
})

authController.post(
  "/rotate-token",
  auth({ tokenType: tokenTypeEnum.REFRESH }),
  async (req, res) => {
    const tokens = await authService.rotateToken(req.user!, req.payload!)
    response({
      res,
      data: tokens,
      message: "token rotated"
    })
  }
)

authController.post("/loginWithGmail", async (req, res) => {
  const { tokens, status } = await authService.loginWithGmail(req.body)
  response({
    res,
    data: tokens,
    status,
    message: status === 200 ? "user logged in" : "user created"
  })
})

authController.post(
  "/logout",
  auth({ tokenType: tokenTypeEnum.REFRESH }),
  async (req, res) => {
    await authService.logout(req.payload!, req.body)
    response({
      res
    })
  }
)

authController.post("/confirm-email", async (req, res) => {
  await authService.confirmEmail(req.body)
  response({
    res,
    message: "Your email confirmed"
  })
})

authController.post("/resend-otp", async (req, res) => {
  await authService.resendOtp(req.body)
  response({
    res,
    message: "New email send"
  })
})

authController.post("/forget-password", async (req, res) => {
  await authService.forgetPassword(req.body)
  response({
    res,
    message: "New email send"
  })
})

authController.post("/verify-forget-password-otp", async (req, res) => {
  const data = await authService.verifyForgetPassword(req.body)
  response({
    res,
    message: "done",
    data
  })
})

authController.post("/reset-password", async (req, res) => {
  const data = await authService.resetPassword(req.body)
  response({
    res,
    message: "done",
    data
  })
})
