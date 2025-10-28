const { signupWithEmail, signupWithPhone } = require("../controllers/auth");

// Router instance
const authRouter = require("express").Router();

// Signup with email
authRouter.route("/user/signupWithEmail").post(signupWithEmail); 

// Signup with phone no
authRouter.route("/user/signupWithPhone").post(signupWithPhone);

module.exports = authRouter;