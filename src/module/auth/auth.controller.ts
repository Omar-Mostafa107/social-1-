import { Router } from "express"
import * as authService from "./auth.service.js"
import { response, tokenTypeEnum, validation, auth } from "../../common/index.js"
import {
  confirmEmailSchema,
  forgetPasswordSchema,
  loginSchema,
  loginWithGmailSchema,
  logoutSchema,
  resendOtpSchema,
  resetPasswordSchema,
  signupSchema,
  verifyForgetPasswordSchema
} from "./auth.validation.js"

export const authController = Router()

authController.post("/signup", validation(signupSchema), async (req, res) => {
  const user = await authService.signup(req.validate!.body as any)
  response({
    res,
    data: user,
    status: 201,
    message: "user created , check your email to confirm it"
  })
})

authController.post("/login", validation(loginSchema), async (req, res) => {
  const tokens = await authService.login(req.validate!.body as any)
  response({
    res,
    data: tokens,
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

authController.post("/loginWithGmail", validation(loginWithGmailSchema), async (req, res) => {
  const { tokens, status } = await authService.loginWithGmail(req.validate!.body as any)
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
  validation(logoutSchema),
  async (req, res) => {
    await authService.logout(req.payload!, (req.validate!.body ?? {}) as any)
    response({
      res,
      message: "logged out"
    })
  }
)

authController.post("/confirm-email", validation(confirmEmailSchema), async (req, res) => {
  await authService.confirmEmail(req.validate!.body as any)
  response({
    res,
    message: "Your email confirmed"
  })
})

authController.post("/resend-otp", validation(resendOtpSchema), async (req, res) => {
  await authService.resendOtp(req.validate!.body as any)
  response({
    res,
    message: "New email send"
  })
})

authController.post("/forget-password", validation(forgetPasswordSchema), async (req, res) => {
  await authService.forgetPassword(req.validate!.body as any)
  response({
    res,
    message: "New email send"
  })
})

authController.post(
  "/verify-forget-password-otp",
  validation(verifyForgetPasswordSchema),
  async (req, res) => {
    const data = await authService.verifyForgetPassword(req.validate!.body as any)
    response({
      res,
      message: "done",
      data
    })
  }
)

authController.post("/reset-password", validation(resetPasswordSchema), async (req, res) => {
  await authService.resetPassword(req.validate!.body as any)
  response({
    res,
    message: "password changed , please login again"
  })
})
