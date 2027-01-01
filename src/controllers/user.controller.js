import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"

//// generate access and refresh token jk
const generateAcessAndRefreshTokens = async(userId)=>{
    try{
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefrershToken()

        user.refreshToken = refreshToken 
        await user.save({validateBeforeSave:false})

        return {accessToken , refreshToken}
    }
    catch(err){
        throw new ApiError(500,"some thing went wrong while creating access and refresh token")
    }
} 

/// register user
const registerUser = asyncHandler(async (req,res) => {

    /// get user details from frontEnd

    const {fullName,username,email,password} = req.body
    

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

    const existedUser  = await User.findOne({
        $or: [{username},{email}]

    })


    if(existedUser){
        throw new ApiError(409,"user with same username and email is already exist");
    }
    
    /// check image 

    const avatarLocalPath = req.files?.avatar[0]?.path; 

    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;


    // check avatar
    if(!avatarLocalPath){
         throw new ApiError(400,"Avatar file is required")
    }
    
    /// now upload file to cloudinary 
    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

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
        coverImage: coverImage?.url || ""
    })

    ///remove password and refresh token field from response ....
    //// check for user creation 


  const createdUser =  await User.findById(user.id).select("-password -refreshToken")
  
  if(!createdUser){
    throw new ApiError(500,"something went wrong while register user")
  }

  return res.status(200).json(
    new ApiResponse(200,createdUser,"user registred successfully")
  )


})

/// Login user
const logInUser = asyncHandler(async(req,res)=>{

    // get data 

    const {email,username,password} = req.body

    // check data 
    if(!(username || email)){
        throw new ApiError(400,"username or password is required"); 
    }

    if (!password) {
    throw new ApiError(400, "password is required");
}

    // find the user 
    const user = await User.findOne({
        $or:[{username},{email}]
    })

    if(!user){
        throw new ApiError(404,"user does not exist");
    }

    // password check 
    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError("404","invalid user credntials")
    }

    /// access and refresh token 
    const {accessToken , refreshToken} = await generateAcessAndRefreshTokens(user._id)

    /// send Cookies 
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options={
        httpOnly:true,
        secure:true
    }

    return res.status(200).
    cookie("accessToken",accessToken,options).
    cookie("refreshToken",refreshToken,options).
    json(
        new ApiResponse (
            200,
        {
            user:loggedInUser,accessToken,refreshToken
        },
        "user logged in successfully!! "
        )
    )
}) 

const logOutUser = asyncHandler(async(req,res)=>{
   await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken: undefined
            }
        },
        {
            new:true
        }
    )
      const options={
        httpOnly:true,
        secure:true,
        sameSite: "lax"
    }

    return res.status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(
        new ApiResponse(200,{},"user logout successfully")
    )

})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await User.findById(decodedToken?._id)
    
        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }
    
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used")
            
        }
    
        const options = {
            httpOnly: true,
            secure: true
        }
    
        const {accessToken, newRefreshToken} = await generateAccessAndRefereshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(
                200, 
                {accessToken, refreshToken: newRefreshToken},
                "Access token refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }

})

const changeCurrentPassword = asyncHandler(async(req,res)=>{
    const {oldPassword,newPassword} = req.body;

    const user = await User.findById(req.user?._id)

    /// now check that the old passowrd and the passwprd which is given by user is match or not.
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)
    
    if(!isPasswordCorrect){
        throw new ApiError(400,"invalid old password");
    }

    user.password = newPassword 
    await user.save({validateBeforeSave:false})

    return res
    .status(200)
    .json(new ApiResponse(200,{},"password changes successfully"))
})

const getCurrentUser = asyncHandler(async(req,res)=>{
    return res
    .status(200)
    .json(new ApiResponse(200,req.user,"current user fetch successfully"))
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
    const {fullName,email} =req.body;
    if(!fullName || !email){
        throw new ApiError(400,"All fields are required");
    }
        const user =await User.findByIdAndUpdate(
            req.user?._id,
            {
                $set :{
                    fullName,   
                    email
                } 
            },
            {new:true}
        ).select("-password")
        return res.status(200)
        .json(new ApiResponse (200,"accounts details updateed successfullly"))
    
})

const updateUserAvatar = asyncHandler(async(req,res)=>
    {

       const avatarLocalPath =  req.file?.path
        
       if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is missing")
       }

      const avatar = await uploadOnCloudinary(avatarLocalPath)
      
      if(!avatar.url){
        throw new ApiError(400,"Error while uploading on avatar")
      }

      const user = await User.findByIdAndUpdate(
        req.user?._id,
        
        {
            $set:{
                avatar : avatar.url
            }
        },
        {new:true}
      ).select("-password")

      
      

       return res
      .status(200)
      .json(
        new ApiResponse(200,user," Avatar image updated successfully")
      )


})

const updateUserCoverImage = asyncHandler(async(req,res)=>
    {
       const coverImageLocalPath =  req.file?.path
        
       if(!coverImageLocalPath){
        throw new ApiError(400,"Cover Image file is missing")
       }

      const coverImage = await uploadOnCloudinary(coverImageLocalPath)
      
      if(!coverImage.url){
        throw new ApiError(400,"Error while uploading on avatar")
      }  

      const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage : coverImage?.url
            }
        },
        {new:true}
      ).select("-password")

      return res
      .status(200)
      .json(
        new ApiResponse(200,user,"User cover image updated successfully")
      )


})

const getUserChannelProfile = asyncHandler(async(req,res)=>{
    const {username} = req.params

    if(!username?.trim()){
        throw ApiError(400,"username is missing")
    }

    const channel = await User.aggregate([
        {
            $match:{
                username: username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from:"Subscription",
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"
            }
        },
        {
            $lookup:{
                from:"Subscription",
                localField:"_id",
                foreignField:"subscriber",
                as:"subscribedTo"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size:"$subscribers"
                },
                channelSubscribedToCount:{
                    $size:"subscribedTo"
                },
                isSubscribed:{
                    $cond:{
                        if:{$in:[req.user?._id,"$subscribers.subsciber"]},
                        then:true,
                        else:false
                    }
                }
            }
        },
        {
            $project:{
                fullName:1,
                username:1 ,
                subscribersCount:1 ,
                channelSubscribedToCount:1 ,
                isSubscribed:1,
                avatar:1,
                coverImage:1,
                email:1



            }

        }
    ])
    if(!channel?.length){
        throw new ApiError(404,"channerl does not exist");
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200,channel[0],"user channel fetched successfully")
    )
})
export {
    registerUser,
    logInUser,
    logOutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile

} 




