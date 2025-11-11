const { createCategory, fetchCategories, updateCategory, deleteCategory } = require("../controllers/category");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const categoryRouter = require("express").Router();

// Create category / Fetch category
categoryRouter.route("/")
.post(authentication("admin"), authorization("admin"), createCategory)
.get(authentication("admin"), authorization("admin"), pagination, fetchCategories);

// Update category / Delete category
categoryRouter.route("/:id")
.put(authentication("admin"), authorization("admin"), updateCategory)
.delete(authentication("admin"), authorization("admin"), deleteCategory);

module.exports = categoryRouter;