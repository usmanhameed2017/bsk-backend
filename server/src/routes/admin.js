const { createAdmin, fetchAllAdmins, fetchSingleAdmin, updateAdmin, deleteAdmin } = require("../controllers/admin");
const { adminAuthentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const adminRouter = require("express").Router();

adminRouter.route("/")
.get(pagination, fetchAllAdmins) // Fetch all admins
.post(createAdmin)               // Create admin

adminRouter.route("/:id")
.get(fetchSingleAdmin) // Fetch single admin
.patch(updateAdmin)    // Update admin
.delete(deleteAdmin)   // Delete admin

module.exports = adminRouter;