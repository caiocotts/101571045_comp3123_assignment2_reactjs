import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import { useState } from 'react'

export default function PasswordField(props: TextFieldProps) {
	const [visible, setVisible] = useState(false)
	return (
		<TextField
			{...props}
			type={visible ? 'text' : 'password'}
			slotProps={{
				input: {
					endAdornment: (
						<InputAdornment position="end">
							<IconButton
								onClick={() => setVisible((v) => !v)}
								edge="end"
								aria-label={visible ? 'Hide password' : 'Show password'}
							>
								{visible ? <VisibilityOff /> : <Visibility />}
							</IconButton>
						</InputAdornment>
					),
				},
			}}
		/>
	)
}
