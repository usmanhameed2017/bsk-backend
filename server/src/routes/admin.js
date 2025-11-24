const { createAdmin, fetchAllAdmins, fetchSingleAdmin, updateAdmin, deleteAdmin } = require("../controllers/admin");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const adminRouter = require("express").Router();

// Create admin / Fetch all admins
adminRouter.route("/")
.post(authentication("admin"), authorization("admin"), createAdmin)
.get(authentication("admin"), authorization("admin"), pagination, fetchAllAdmins);             

// Fetch single admin / Edit admin / Delete admin
adminRouter.route("/:id")
.get(authentication("admin"), authorization("admin"), fetchSingleAdmin)
.patch(authentication("admin"), authorization("admin"),updateAdmin) 
.delete(authentication("admin"), authorization("admin"), deleteAdmin);

module.exports = adminRouter;