import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { Employee, User } from './model/index.ts'

let mongo: MongoMemoryServer

beforeAll(async () => {
	mongo = await MongoMemoryServer.create()
	await mongoose.connect(mongo.getUri())
	await Promise.all([User.init(), Employee.init()])
})

afterEach(async () => {
	await Promise.all([User.deleteMany({}), Employee.deleteMany({})])
})

afterAll(async () => {
	await mongoose.disconnect()
	await mongo.stop()
})
