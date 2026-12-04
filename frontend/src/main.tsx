import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { NotificationProvider } from './context/NotificationContext.tsx'
import theme from './theme.ts'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
	<StrictMode>
		<ThemeProvider theme={theme} defaultMode="system">
			<CssBaseline />
			<BrowserRouter>
				<NotificationProvider>
					<AuthProvider>
						<App />
					</AuthProvider>
				</NotificationProvider>
			</BrowserRouter>
		</ThemeProvider>
	</StrictMode>,
)
