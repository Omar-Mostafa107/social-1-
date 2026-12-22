import { createTransport, type SendMailOptions } from "nodemailer"
import configService from "../../config/config.service.js"

export const transporter = createTransport({
  service: "gmail",
  auth: {
    user: configService.EMAIL_USER,
    pass: configService.EMAIL_PASS
  }
})

transporter
  .verify()
  .then(() => console.info("Mail server is ready"))
  .catch((err: Error) => console.error("Mail verification failed:", err.message))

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
    await transporter.sendMail({
      from: `"${configService.APP_NAME}" <${configService.EMAIL_USER}>`,
      ...receivers,
      subject,
      html
    })
  } catch (e) {
    console.error(e)
  }
}
