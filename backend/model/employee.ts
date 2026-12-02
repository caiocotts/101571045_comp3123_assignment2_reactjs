import { model, Schema } from 'mongoose'

const requiredString = (field: string, maxLength: number) => ({
	type: String,
	required: [true, `${field} is required`] as [true, string],
	trim: true,
	maxlength: [
		maxLength,
		`${field} must be at most ${maxLength} characters`,
	] as [number, string],
})

const Employee = model(
	'Employee',
	new Schema(
		{
			owner: {
				type: Schema.Types.ObjectId,
				ref: 'User',
				required: true,
				index: true,
			},
			firstName: requiredString('firstName', 50),
			lastName: requiredString('lastName', 50),
			email: {
				...requiredString('email', 254),
				lowercase: true,
				match: [
					/^[^\s@]+@[^\s@]+\.[^\s@]+$/,
					'email must be a valid email address',
				],
			},
			position: requiredString('position', 100),
			salary: {
				type: Number,
				required: [true, 'salary is required'],
				min: [0, 'salary must not be negative'],
			},
			dateOfJoining: {
				type: Date,
				required: [true, 'dateOfJoining is required'],
			},
			department: requiredString('department', 100),
			profilePicture: { type: String, default: null },
		},
		{
			timestamps: true,
			toJSON: {
				versionKey: false,
				transform: (_doc, ret: Record<string, unknown>) => {
					delete ret.owner
					return ret
				},
			},
		},
	),
)

export default Employee
