const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");
const bcrypt = require("bcrypt");

// Schema
const adminSchema = new Schema({
    username:{ type:String, unique:[true, "This username is already taken"], lowercase:true, trim:true, required:true },
    password:{ type:String, trim:true, minlength:[6, "Password must be at least 6 characters"], required:true },
    role:{ type:String, enum:["admin"], default:"admin", required:true }
}, { timestamps: true });

// Inject plugin
adminSchema.plugin(aggregatePaginate);

// Hash password
adminSchema.pre("save", async function(next) {
    if(!this.isModified("password")) return next();
    try 
    {
        this.password = await bcrypt.hash(this.password, 10);
        return next();
    } 
    catch(error) 
    {
        console.log("Failed to hash password before saving", error.message);
        return next();
    }
});

// Match password
adminSchema.methods.matchPassword = async function(password) {
    if(!password) return false;
    try 
    {
       return await bcrypt.compare(password, this.password); 
    } 
    catch (error) 
    {
        console.log("Failed to compare password", error.message);
        return false;
    }
}

// Model
const Admin = model("Admin", adminSchema);

module.exports = Admin;