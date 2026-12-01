import { model, Schema } from 'mongoose'

const User = model(
	'User',
	new Schema(
		{
			username: {
				type: String,
				required: [true, 'username is required'],
				trim: true,
				unique: true,
				minlength: [3, 'username must be at least 3 characters'],
				maxlength: [30, 'username must be at most 30 characters'],
				match: [
					/^[a-zA-Z0-9_.-]+$/,
					'username may only contain letters, numbers, ".", "_" and "-"',
				],
			},
			email: {
				type: String,
				required: [true, 'email is required'],
				unique: true,
				trim: true,
				lowercase: true,
				match: [
					/^[^\s@]+@[^\s@]+\.[^\s@]+$/,
					'email must be a valid email address',
				],
			},
			password: {
				type: String,
				trim: true,
				required: [true, 'password is required'],
			},
		},
		{ timestamps: true },
	),
)

export default User
