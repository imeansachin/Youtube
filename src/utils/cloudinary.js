import {v2 as cloudinary } from "cloudinary";


 // Configuration
    cloudinary.config({ 
        cloud_name:process.env.CLOUDINARY_NAME, 
        api_key: process.env.API_KEY , 
        api_secret:  process.env.API_SECRET
    }); 


    const uploadOnCloudinary = aync (localFilePath)=>{
        try{
            if(!localFilePath) return null;
            /// upload the file on cloudinary 
           const response = await cloudinary.uploader.upload(localFilePath,{
                resource_type:"auto"
            })

            //file has been uploaded successful
            console.log("file has benn uploded on cloudinary succcessfully",response.url);
            return response;

        }
        catch(err){
            fs.unlinkSync(localFilePath) // remove the locally saved temporary file as the upload operation got failed;
            return null;

        }
    }

    export {uploadOnCloudinary}