import mongoose from 'mongoose'
import app from './app'

const PORT = process.env.PORT || ''
const DB_STRING = process.env.DB_STRING || ''

await mongoose.connect(DB_STRING)

app.listen(PORT, () => {
	console.log(`server ready to accept requests\nlistening on port: ${PORT}`)
})
