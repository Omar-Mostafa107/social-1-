import type { RequestHandler } from "express"
import multer from "multer"
import crypto from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileTypeFromBuffer, type FileTypeResult } from "file-type"
import { BadRequestException } from "../utils/exceptions.js"
import { UPLOADS_ROOT } from "../utils/files.js"

export const fileTypes = {
  image: ["image/jpeg", "image/png", "image/webp"],
  pdf: ["application/pdf"]
} as const

interface MulterOptions {
  types?: readonly string[]
  maxFileSize?: number
}

interface ProcessFilesOptions {
  types?: readonly string[]
  storageFolder?: string
}

interface SaveFileParams {
  file: Express.Multer.File
  storageFolder: string
  detected: FileTypeResult
}

export const multerMiddleWare = ({
  types = fileTypes.image,
  maxFileSize = 5
}: MulterOptions = {}) => {
  const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
    if (!types.includes(file.mimetype)) {
      return cb(Object.assign(new Error("not allowed file type"), { cause: 400 }))
    }
    cb(null, true)
  }

  return multer({
    storage: multer.memoryStorage(),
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
      const [detected] = await detectTypes([req.file], types)
      req.file = await saveFile({ file: req.file, storageFolder, detected })
    } else if (Array.isArray(req.files) && req.files.length > 0) {
      const detected = await detectTypes(req.files, types)
      req.files = await Promise.all(
        req.files.map((file, i) => saveFile({ file, storageFolder, detected: detected[i] }))
      )
    }
    next()
  }
}

const detectTypes = async (
  files: Express.Multer.File[],
  types: readonly string[]
): Promise<FileTypeResult[]> => {
  const results = await Promise.all(files.map((file) => fileTypeFromBuffer(file.buffer)))
  results.forEach((result) => {
    if (!result || !types.includes(result.mime)) {
      BadRequestException("not allowed file type")
    }
  })
  return results as FileTypeResult[]
}

const saveFile = async ({
  file,
  storageFolder,
  detected
}: SaveFileParams): Promise<Express.Multer.File> => {
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${detected.ext}`
  const dir = join(UPLOADS_ROOT, storageFolder)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, filename), file.buffer)

  file.mimetype = detected.mime
  file.filename = filename
  file.destination = dir
  file.path = `/uploads/${storageFolder}/${filename}`
  delete (file as { buffer?: Buffer }).buffer
  return file
}
