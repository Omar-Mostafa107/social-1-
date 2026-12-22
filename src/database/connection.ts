import mongoose from "mongoose"
import configService from "../config/config.service.js"
import { client } from "./redis.connection.js"

export const dbConnect = async (): Promise<void> => {
  try {
    await mongoose.connect(configService.DB_URI)
    await mongoose.syncIndexes()
    console.info("DB connected")
    await client.connect()
    console.info("redis connected")
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    console.log(message)
    process.exit(1)
  }
}
