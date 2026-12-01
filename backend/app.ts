import express, {
	type NextFunction,
	type Request,
	type Response,
} from 'express'
import { employeeRouter, userRouter } from './api'

const app = express()
const baseEndpoint = '/api/v1'

app.use(express.json())

app.use(`${baseEndpoint}/emp`, employeeRouter)
app.use(`${baseEndpoint}/user`, userRouter)

app.use((_, res) => {
	res.status(404).json({ error: 'Route not found' })
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
	if (err instanceof SyntaxError && 'body' in err) {
		return res.status(400).json({ error: 'Request body must be valid JSON' })
	}
	console.error(err)
	res.status(500).json({ error: 'Internal server error' })
})

export default app
