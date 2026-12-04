import Avatar from '@mui/material/Avatar'
import { assetUrl } from '../api/client.ts'
import type { Employee } from '../api/employees.ts'
import { fullName, initials } from '../utils/format.ts'

type Props = {
	employee: Pick<Employee, 'firstName' | 'lastName' | 'profilePicture'>
	size?: number
	src?: string
}

export default function EmployeeAvatar({ employee, size = 40, src }: Props) {
	return (
		<Avatar
			src={src ?? assetUrl(employee.profilePicture)}
			alt={fullName(employee)}
			sx={{
				width: size,
				height: size,
				fontSize: size * 0.4,
				bgcolor: 'primary.main',
				color: 'primary.contrastText',
			}}
		>
			{initials(employee)}
		</Avatar>
	)
}
