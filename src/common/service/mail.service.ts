import { createTransport, type SendMailOptions } from "nodemailer"
import configService from "../../config/config.service.js"

export const transporter = createTransport({
  service: "gmail",
  auth: {
    user: configService.EMAIL_USER,
    pass: configService.EMAIL_PASS
  }
})

try {
  await transporter.verify()
  console.log("Server is ready to take our messages")
} catch (err) {
  console.error("Verification failed:", err)
}

interface SendMailParams {
  receivers: Pick<SendMailOptions, "to" | "cc" | "bcc">
  subject: string
  html: string
}

export const sendMail = async ({
  receivers,
  subject,
  html
}: SendMailParams): Promise<void> => {
  try {
    const info = await transporter.sendMail({
      from: `Saraha-49<${configService.EMAIL_USER}>`,
      ...receivers,
      subject,
      html
    })
    console.log(info)
  } catch (e) {
    console.error(e)
  }
}
