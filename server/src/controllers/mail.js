const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const sendEmail = require("../service/mailer");
const fs = require("fs");
const path = require("path");
const { gmail } = require("../constants");

// Send mail via contact us
const contactUs = async (request, response) => {
    try 
    {
        // Get fields and validate
        const { uid, name, email, message } = request.body;
        if(!uid) throw new ApiError(404, "Firebase ID is missing");
        if(!name) throw new ApiError(400, "Name is required");
        if(!email) throw new ApiError(400, "Email is required");
        if(!message) throw new ApiError(400, "Message is required");

        // Find user
        const user = await User.findOne({ uid:uid }).select("email isVerified");
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");

        // Email check
        if(email !== user.email) throw new ApiError(400, "Invalid email! This email address is not registered in our application");

        // Only verified emails can send mails
        if(!user.isVerified.email) throw new ApiError(400, "Only verified emails are allowed to send mails. Please verify your email first!");

        // Get HTML template
        const html = fs.readFileSync(path.resolve(__dirname, "../../public/contactus.html"), "utf-8");

        // Replace placeholders
        const filledHtml = html
        .replaceAll('{{webLogo}}', process.env.WEB_LOGO)
        .replaceAll('{{name}}', name)
        .replaceAll('{{email}}', email)
        .replaceAll('{{message}}', message);

        // Send mail
        const result = await sendEmail(gmail, `📬 Contact us`, filledHtml);      
        if(!result) throw new ApiError(500, "Unable to send email");        

        // Response
        return response.status(200).json(new ApiResponse(200, null, "Your feedback has been sent to BSK-TV Team"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { contactUs };