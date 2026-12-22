import express from "express"
import cors from "cors"
import helmet from "helmet"
import geoip from "geoip-lite"
import morgan from "morgan"
import configService from "./config/config.service.js"
import { dbConnect } from "./database/connection.js"
import { errorHandler, UnauthorizedException } from "./common/index.js"
import { authController, messageController, userController } from "./module/index.js"

if (process.env.NODE_ENV === "production") {
  console.log = () => {}
  console.error = () => {}
}

const app = express()
const port = configService.port

await dbConnect()

app.use(morgan("dev"))

app.use(express.json())
app.use(async (req, _res, next) => {
  console.log(req.ip)
  console.log(req.ips)
  const rawIp = req.headers["x-forward-for"]
  const ip = Array.isArray(rawIp) ? rawIp[0] : (rawIp ?? "")
  const data = geoip.lookup(ip)
  console.log(data)
  next()
})
app.use(helmet())
app.use(
  cors({
    origin: function (origin, cb) {
      if (origin !== undefined && !configService.ORIGINS.includes(origin)) {
        throw UnauthorizedException()
      }
      cb(null, origin)
    }
  })
)

app.use("/auth", authController)
app.use("/user", userController)
app.use("/message", messageController)

app.get("/", (_req, res) => {
  res.status(200).json({
    message: "i'm running"
  })
})

app.use(errorHandler)

app.listen(port, () => {
  console.info(`server is running on port ${port}`)
})
