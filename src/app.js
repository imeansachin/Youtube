import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials:true
}))

app.use(express.json({
    limit:"16kb"
}))

app.use(express.urlencoded({extended:"true",limit:"16kb"}))

app.use(express.static("public"));

app.use(cookieParser());

/// Routes

app.get("/test", (req, res) => {
    console.log("TEST ROUTE WORKING");
    res.send("Backend is working!");
});

import userRouter from "./routes/user.routes.js";


// routes declaration 
app.use("/api/v1/users",userRouter);




export {app}
