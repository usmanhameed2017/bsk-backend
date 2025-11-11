const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const categorySchema = new Schema({
    // Basic Info
    name: { type:String, required:true, trim:true, unique:[true, "This category name is already exist. Please try different category name"] },

    // Category creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps:true });

// Inject plugin
categorySchema.plugin(aggregatePaginate);

// Model
const Category = model("Category", categorySchema);

module.exports = Category;