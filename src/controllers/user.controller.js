import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"
const registerUser = asyncHandler(async (req,res) => {

    /// get user details from frontEnd

    const {fullName,username,email,password} = req.body
    console.log("email: ", email);
    console.log("fullName:",fullName)

    /// empty validation check that filed is empty or not .............
    // if(fullName == ""){
    //     throw new ApiError(404,"fullName is required")
    // } 
    // if(fullName == ""){
    //     throw new ApiError(404,"fullName is required")
    // }
    //   if(fullName == ""){
    //     throw new ApiError(404,"fullName is required")
    // }

    //// here is the optimized code that can be used by experenced coder ..

    if(
        [fullName,email,username,password].some((fields)=>fields?.trim()==="")

    ){
        throw new ApiError(404,"all fields are required");

    }
  
    /// check if user is exists or not .... so first import user
    const existedUser  = User.findOne({
        $or: [{username},{email}]

    })
    if(existedUser){
        throw new ApiError(409,"user with same username and email is already exist");
    }
    
    /// check image 

    const avatarLocalPath = req.files?.avatar[0]?.path; 

    const coverImageLocalPath = req.files?.coverImage[0]?.path;


    // check avatar
    if(!avatarLocalPath){
         throw new ApiError(400,"Avatar file is required")
    }
    
    /// now upload file to cloudinary 
    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const converImage = await uploadOnCloudinary(coverImageLocalPath)

    if(!avatar){
        throw new ApiError(400,"Avatar is required")
    }

    // now entry in db 

     const user = await User.create({
        fullName,
        username:username.toLowerCase(),
        password,
        email,
        avatar:avatar.url,
        coverImage: converImage?.url || ""
    })

    ///remove password and refresh token field from response ....
    //// check for user creation 


  const createdUser =  await User.findById(user.id).select("-password -refreshToken")
  
  if(!createdUser){
    throw new ApiError(500,"something went wrong while register user")
  }

  return res.send(200).json(
    new ApiResponse(200,createdUser,"user registred successfully")
  )


})





export {registerUser} 


