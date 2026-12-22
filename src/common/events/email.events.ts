import { EventEmitter } from "node:events"
import { emailEventsEnum } from "../enums/index.js"
import { sendMail } from "../service/mail.service.js"
import { emailTemplate } from "../templates/templates.js"

interface EmailEventPayload {
  receivers: { to: string | string[] }
  otp: string
}

export const emailEvents = new EventEmitter()

emailEvents.on(emailEventsEnum.SIGNUP, async ({ receivers, otp }: EmailEventPayload) => {
  try {
    await sendMail({
      receivers,
      subject: "Confirm email",
      html: emailTemplate({
        title: "Confirm email",
        message: "Confirm your email",
        otp
      })
    })
  } catch (e) {
    console.error(e)
  }
})

emailEvents.on(emailEventsEnum.FORGET, async ({ receivers, otp }: EmailEventPayload) => {
  try {
    await sendMail({
      receivers,
      subject: "Forget password",
      html: emailTemplate({
        title: "Forget password",
        message: "Reset your password",
        otp
      })
    })
  } catch (e) {
    console.error(e)
  }
})
