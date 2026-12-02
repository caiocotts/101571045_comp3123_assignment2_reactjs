import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config.ts'

export const PICTURE_URL_PREFIX = '/uploads/'
export const MAX_PICTURE_BYTES = 2 * 1024 * 1024

export const pictureExtensions: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp',
}

export const newPictureName = (mimetype: string) =>
	`${randomUUID()}${pictureExtensions[mimetype]}`

export const pictureUrl = (filename: string) =>
	`${PICTURE_URL_PREFIX}${filename}`

const fileOf = (url: string) => path.join(config.uploadDir, path.basename(url))

export const removePicture = async (url: string | null | undefined) => {
	if (!url?.startsWith(PICTURE_URL_PREFIX)) {
		return
	}
	await fs.rm(fileOf(url), { force: true })
}

const signatures: Record<string, (b: Buffer) => boolean> = {
	'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
	'image/png': (b) =>
		b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
	'image/webp': (b) =>
		b.toString('latin1', 0, 4) === 'RIFF' &&
		b.toString('latin1', 8, 12) === 'WEBP',
}

export const contentMatchesType = async (file: string, mimetype: string) => {
	const handle = await fs.open(file)
	try {
		const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0)
		return signatures[mimetype]?.(buffer) ?? false
	} finally {
		await handle.close()
	}
}
