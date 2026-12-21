import connectDB from "./db/index.js";

import dotenv from "dotenv";
import {app} from "./app.js"

dotenv.config({
    path: './.env'
})

connectDB()
.then(()=>{
    app.on("error",(err)=>{
        console.log("ERROR : ", err);
        throw err;
    })
    app.listen( process.env.PORT ||8000,()=>{
        console.log(`server is running on the port ${process.env.PORT}`)
    })
})
.catch((err)=>{
    console.log(`MongoDb connection failed !!! ${err}`)
})



















// (async()=>{
//     try{
//          await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)

//     }
//     catch(error){
// console.error("Error:",error)
// throw err 
//     }

// })()