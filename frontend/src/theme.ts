import { createTheme } from '@mui/material/styles'

const theme = createTheme({
	cssVariables: { colorSchemeSelector: 'data' },
	colorSchemes: {
		light: {
			palette: {
				primary: { main: '#2f5d50' },
				secondary: { main: '#b5651d' },
				background: { default: '#f6f4ef', paper: '#ffffff' },
			},
		},
		dark: {
			palette: {
				primary: { main: '#7fbfa9' },
				secondary: { main: '#e3a466' },
				background: { default: '#121614', paper: '#1b201e' },
			},
		},
	},
	shape: { borderRadius: 10 },
	typography: {
		fontFamily:
			'"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
		h4: { fontWeight: 700, letterSpacing: '-0.02em' },
		h5: { fontWeight: 700, letterSpacing: '-0.01em' },
		button: { textTransform: 'none', fontWeight: 600 },
	},
	components: {
		MuiPaper: { defaultProps: { elevation: 0 } },
		MuiCard: { defaultProps: { variant: 'outlined' } },
		MuiTextField: { defaultProps: { fullWidth: true } },
		MuiTableCell: {
			styleOverrides: { head: { fontWeight: 600, whiteSpace: 'nowrap' } },
		},
	},
})

export default theme
