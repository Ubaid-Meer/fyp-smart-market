import dotenv from 'dotenv'
dotenv.config();
import express from 'express'
import mongoose  from 'mongoose'
import cors from 'cors'
const PORT=process.env.PORT||5000;
import  connectDB  from "./config/db.js";
import userRoutes from './routes/userRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import workerRoutes from './routes/workerRoutes.js'
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js"
connectDB()
const app=express()
app.use(cors())
app.use(express.json())
app.get("/",(req,res)=>{
    res.json({
        mesage:"Smart Labour MarketPlace API is Running"
    });

})
app.use("/api/users",userRoutes)
app.use("/api/admin",adminRoutes)
app.use('/api/workers',workerRoutes)
app.use("/api/bookings",bookingRoutes)
app.use('/api/reviews',reviewRoutes);
app.listen(PORT,()=>{
    console.log(`Server is Running on port :${PORT}`)
})