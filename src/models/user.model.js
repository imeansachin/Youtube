import mongoose from "mongoose"
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt" 

const userSchema = new mongoose.Schema(
    {
        username:{
            type:String,
            required:true,
            unique:true,
            trim:true,
            lowercase:true,
            index:true
        },
        email:{
            type:String,
            required:true,
            unique:true,
            trim:true,
            lowercase:true
        },
        fullName: {
            type:String,
            required:true,
            trim:true,
            index:true

        },
        avatar:{                   ////////// cloudinary url
            type:String,
            required:true
            
        },
        coverImage: {
            type:String,
        },
        WatchHistory:[
            {
                type: mongoose.Schema.Types.ObjectId,
                ref:"Video"
            }
        ],
        password:{
            type:String,
            required:[true,"password is mandatory"]
        },
        refreshToken:{
            type:String
        }

    
},{
    timestamps:true
});

// when password is saved or mmodified then this function run that just convert the plain text password into hash .
userSchema.pre("save",async function(){
    if(!this.isModified("password"))return ;

    this.password= await bcrypt.hash(this.password,10);

})

// this function use this compare hash password which is store in database and the password which is given by user currently
userSchema.methods.isPasswordCorrect= async function (password){
    return await bcrypt.compare(password,this.password);
}

userSchema.methods.generateAccessToken = function(){
    return jwt.sign({
        _id : this._id,
        email : this.email,
        username:this.username,
        fullName : this.fullName
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
        expiresIn:process.env.ACCESS_TOKEN_EXPIRY
    }
)
}

userSchema.methods.generateRefrershToken= function(){
    return jwt.sign({
        _id : this._id
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
        expiresIn:process.env.REFRESH_TOKEN_EXPIRY
    }
)
}



export const User=mongoose.model("User",userSchema)