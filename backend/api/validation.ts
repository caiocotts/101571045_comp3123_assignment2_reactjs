import mongoose from 'mongoose'

export type FieldErrors = Record<string, string>

export const validationFailed = (fields: FieldErrors) => ({
	error: 'Validation failed',
	fields,
})

export const missingFields = (keys: string[]) =>
	validationFailed(
		Object.fromEntries(keys.map((key) => [key, `${key} is required`])),
	)

export const fromMongooseValidationError = (
	err: mongoose.Error.ValidationError,
) => {
	const fields: FieldErrors = {}
	for (const [path, fieldError] of Object.entries(err.errors)) {
		fields[path] =
			fieldError instanceof mongoose.Error.CastError
				? `${path} must be a valid ${fieldError.kind.toLowerCase()}`
				: fieldError.message
	}
	return validationFailed(fields)
}
