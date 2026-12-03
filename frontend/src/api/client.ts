import axios from 'axios'
import { readToken } from '../services/session.ts'

export const API_ORIGIN = (
	import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '')

const api = axios.create({
	baseURL: `${API_ORIGIN}/api/v1`,
	timeout: 15_000,
})

let onUnauthorized: (() => void) | null = null

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
	onUnauthorized = handler
}

api.interceptors.request.use((config) => {
	const token = readToken()
	if (token) {
		config.headers.Authorization = `Bearer ${token}`
	}
	return config
})

api.interceptors.response.use(undefined, (error) => {
	if (
		axios.isAxiosError(error) &&
		error.response?.status === 401 &&
		error.config?.headers?.Authorization
	) {
		onUnauthorized?.()
	}
	return Promise.reject(error)
})

export const assetUrl = (path: string | null | undefined) => {
	if (!path) {
		return undefined
	}
	return /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`
}

export default api
