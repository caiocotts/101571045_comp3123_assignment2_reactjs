import fs from 'node:fs/promises'
import type { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import { validationFailed } from '../api/validation.ts'
import config from '../config.ts'
import {
	contentMatchesType,
	MAX_PICTURE_BYTES,
	newPictureName,
	pictureExtensions,
} from '../services/pictures.ts'

export const PICTURE_FIELD = 'profilePicture'

class InvalidPictureType extends Error {}

const upload = multer({
	storage: multer.diskStorage({
		destination: config.uploadDir,
		filename: (_req, file, cb) => cb(null, newPictureName(file.mimetype)),
	}),
	limits: { fileSize: MAX_PICTURE_BYTES, files: 1, fields: 20 },
	fileFilter: (_req, file, cb) => {
		if (file.mimetype in pictureExtensions) {
			cb(null, true)
		} else {
			cb(new InvalidPictureType())
		}
	},
}).single(PICTURE_FIELD)

const multerMessages: Partial<Record<multer.ErrorCode, string>> = {
	LIMIT_FILE_SIZE: `${PICTURE_FIELD} must be ${MAX_PICTURE_BYTES / 1024 / 1024} MB or smaller`,
	LIMIT_UNEXPECTED_FILE: `Only one file is allowed, in the ${PICTURE_FIELD} field`,
	LIMIT_FILE_COUNT: `Only one file is allowed, in the ${PICTURE_FIELD} field`,
}

const badPicture = (res: Response, message: string) =>
	res.status(400).json(validationFailed({ [PICTURE_FIELD]: message }))

const typeMessage = `${PICTURE_FIELD} must be a JPEG, PNG or WebP image`

const pictureUpload = (req: Request, res: Response, next: NextFunction) =>
	upload(req, res, async (err: unknown) => {
		if (err instanceof InvalidPictureType) {
			return badPicture(res, typeMessage)
		}
		if (err instanceof multer.MulterError) {
			return badPicture(res, multerMessages[err.code] ?? err.message)
		}
		if (err) {
			return next(err)
		}
		if (
			req.file &&
			!(await contentMatchesType(req.file.path, req.file.mimetype))
		) {
			await fs.rm(req.file.path, { force: true })
			return badPicture(res, typeMessage)
		}
		next()
	})

export default pictureUpload
