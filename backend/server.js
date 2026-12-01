const dotenv = require('dotenv')
dotenv.config()
const app = require('./src/app')
const connectDB = require('./src/config/db')

const port = process.env.PORT || 8000

const startServer = async () => {
    await connectDB()
    app.listen(port, '0.0.0.0', () => {
        console.log(`Server is running on port ${port}`)
    })
}

startServer().catch((err) => {
    console.error('Server startup failed:', err.message)
    process.exit(1)
})