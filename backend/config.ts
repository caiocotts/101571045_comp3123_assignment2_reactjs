const env = (name: string, fallback?: string): string => {
	const value = process.env[name] ?? fallback
	if (value === undefined || value === '') {
		throw new Error(`Missing required environment variable ${name}`)
	}
	return value
}

const config = {
	port: Number(env('PORT', '3000')),
	mongodbUri: env(
		'MONGODB_URI',
		'mongodb://localhost:27017/comp3123_assignment2',
	),
	jwtSecret: env('JWT_SECRET'),
	jwtExpiresIn: env('JWT_EXPIRES_IN', '2h'),
	corsOrigin: env('CORS_ORIGIN')
		.split(',')
		.map((origin) => origin.trim()),
	uploadDir: env('UPLOAD_DIR', 'uploads'),
	logDir: process.env.LOG_DIR ?? 'logs',
	authRateLimit: Number(env('AUTH_RATE_LIMIT', '20')),
	authRateWindowMinutes: Number(env('AUTH_RATE_WINDOW_MINUTES', '15')),
}

export default config
