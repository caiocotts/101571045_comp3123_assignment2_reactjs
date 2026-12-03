import axios from 'axios'

export type FieldErrors = Record<string, string>

type ErrorBody = { error?: unknown; fields?: unknown }

const bodyOf = (err: unknown): ErrorBody =>
	axios.isAxiosError(err) &&
	err.response?.data &&
	typeof err.response.data === 'object'
		? (err.response.data as ErrorBody)
		: {}

export const statusOf = (err: unknown) =>
	axios.isAxiosError(err) ? err.response?.status : undefined

export const fieldErrorsOf = (err: unknown): FieldErrors => {
	const { fields } = bodyOf(err)
	return fields && typeof fields === 'object' ? (fields as FieldErrors) : {}
}

export const messageOf = (
	err: unknown,
	fallback = 'Something went wrong. Please try again.',
) => {
	if (axios.isCancel(err)) {
		return ''
	}
	if (!axios.isAxiosError(err)) {
		return fallback
	}
	if (!err.response) {
		return err.code === 'ECONNABORTED'
			? 'The server took too long to respond. Please try again.'
			: 'Cannot reach the server. Check your connection and try again.'
	}

	const status = err.response.status
	const { error, fields } = bodyOf(err)
	if (status === 429) {
		return 'Too many attempts. Please wait a few minutes and try again.'
	}
	if (status >= 500) {
		return 'The server ran into a problem. Please try again later.'
	}
	if (status === 400 && fields) {
		return 'Please fix the highlighted fields.'
	}
	if (status === 404) {
		return 'This employee does not exist, or you do not have access to it.'
	}
	return typeof error === 'string' ? error : fallback
}
