import api from './client.ts'

export type User = { id: string; username: string; email: string }

export type SignupRequest = {
	username: string
	email: string
	password: string
}

export const login = async (identifier: string, password: string) => {
	const key = identifier.includes('@') ? 'email' : 'username'
	const { data } = await api.post<{ token: string; user: User }>(
		'/user/login',
		{ [key]: identifier.trim(), password },
	)
	return data
}

export const signup = async (request: SignupRequest) => {
	const { data } = await api.post<User>('/user/signup', request)
	return data
}
