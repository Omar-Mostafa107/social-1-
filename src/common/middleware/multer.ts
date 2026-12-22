import type { RequestHandler } from "express"
import multer from "multer"
import fs from "node:fs"
import { fileTypeFromBuffer, fileTypeFromFile } from "file-type"
import { BadRequestException } from "../utils/exceptions.js"

export const fileTypes = {
  image: ["image/jpeg", "image/jpg", "image/png"],
  pdf: ["application/pdf"]
} as const

interface MulterOptions {
  storageFolder?: string
  types?: readonly string[]
  maxFileSize?: number
}

interface ProcessFilesOptions {
  types?: readonly string[]
  storageFolder?: string
}

interface CheckFileParams {
  file: Express.Multer.File
  storageFolder: string
  types: readonly string[]
}

export const multerMiddleWare = ({
  types = fileTypes.image,
  maxFileSize = 5
}: MulterOptions = {}) => {
  const memStorage = multer.memoryStorage()

  const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
    if (!types.includes(file.mimetype)) {
      return cb(new Error("not allowed file type"))
    }
    cb(null, true)
  }

  return multer({
    storage: memStorage,
    fileFilter,
    limits: {
      fileSize: maxFileSize * 1024 * 1024
    }
  })
}

export const processFiles = ({
  types = fileTypes.image,
  storageFolder = "general"
}: ProcessFilesOptions = {}): RequestHandler => {
  return async (req, _res, next) => {
    if (req.file) {
      req.file = await checkFile({ file: req.file, storageFolder, types })
    } else if (Array.isArray(req.files) && req.files.length > 0) {
      const data = req.files.map((file) => checkFile({ file, storageFolder, types }))
      req.files = await Promise.all(data)
    } else if (req.files && typeof req.files === "object" && Object.keys(req.files).length > 0) {
      const entries = Object.entries(req.files)
      const updatedFiles: Record<string, Express.Multer.File[]> = {}
      for (const [field, files] of entries) {
        updatedFiles[field] = await Promise.all(
          files.map((file) => checkFile({ file, storageFolder, types }))
        )
      }
      req.files = updatedFiles
    }
    next()
  }
}

const checkFile = async ({
  file,
  storageFolder,
  types
}: CheckFileParams): Promise<Express.Multer.File> => {
  console.log(file)
  const result = file.buffer
    ? await fileTypeFromBuffer(file.buffer)
    : await fileTypeFromFile(file.path)
  console.log(result)

  if (!result || !types.includes(result.mime) || file.mimetype !== result.mime) {
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path)
    }
    BadRequestException("not allowed type")
  }

  if (file.buffer) {
    const dirPath = `./uploads/${storageFolder}`
    const fullPath = `${dirPath}/${Date.now()}-${file.originalname}`
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true })
    }
    fs.writeFileSync(fullPath, file.buffer)
    file.path = fullPath
  }

  return file
}
