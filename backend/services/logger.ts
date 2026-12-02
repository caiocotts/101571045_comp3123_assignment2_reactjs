import fs from 'node:fs'
import path from 'node:path'
import config from '../config.ts'

type Level = 'info' | 'warn' | 'error'

const files = new Map<string, fs.WriteStream>()

const fileFor = (name: string) => {
	let stream = files.get(name)
	if (stream === undefined) {
		fs.mkdirSync(config.logDir, { recursive: true })
		stream = fs.createWriteStream(path.join(config.logDir, name), {
			flags: 'a',
		})
		files.set(name, stream)
	}
	return stream
}

const write = (file: string, level: Level, message: string, data = {}) => {
	const line = JSON.stringify({
		time: new Date().toISOString(),
		level,
		message,
		...data,
	})
	if (config.logDir === '') {
		return
	}
	fileFor(file).write(`${line}\n`)
	if (level === 'error') {
		console.error(line)
	} else {
		console.log(line)
	}
}

const logger = {
	info: (message: string, data?: object) =>
		write('app.log', 'info', message, data),
	warn: (message: string, data?: object) =>
		write('app.log', 'warn', message, data),
	error: (message: string, data?: object) =>
		write('error.log', 'error', message, data),
	access: (data: object) => write('access.log', 'info', 'request', data),
}

export default logger
