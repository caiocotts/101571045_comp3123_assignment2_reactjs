import type { User } from '../api/auth.ts'

const TOKEN_KEY = 'staffbook.token'
const USER_KEY = 'staffbook.user'

export type Session = { token: string; user: User }

const tokenExpired = (token: string) => {
	try {
		const payload = JSON.parse(
			atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
		)
		return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()
	} catch {
		return true
	}
}

export const readToken = () => {
	try {
		return localStorage.getItem(TOKEN_KEY)
	} catch {
		return null
	}
}

export const clearSession = () => {
	try {
		localStorage.removeItem(TOKEN_KEY)
		localStorage.removeItem(USER_KEY)
	} catch {}
}

export const loadSession = (): Session | null => {
	try {
		const token = localStorage.getItem(TOKEN_KEY)
		const user = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')
		if (token && user && !tokenExpired(token)) {
			return { token, user }
		}
	} catch {}
	clearSession()
	return null
}

export const saveSession = ({ token, user }: Session) => {
	localStorage.setItem(TOKEN_KEY, token)
	localStorage.setItem(USER_KEY, JSON.stringify(user))
}
