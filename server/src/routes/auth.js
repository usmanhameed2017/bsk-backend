const { signupWithEmail, signupWithPhone, userLogin, profileLogin } = require("../controllers/auth");

// Router instance
const authRouter = require("express").Router();

// Signup with email
authRouter.route("/user/signupWithEmail").post(signupWithEmail); 

// Signup with phone no
authRouter.route("/user/signupWithPhone").post(signupWithPhone);

// User login
authRouter.route("/user/login").post(userLogin);

// Profile login
authRouter.route("/profile/login").post(profileLogin);

module.exports = authRouter;