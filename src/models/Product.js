const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        price: { type: Number, required: true, min: 0 },
        image: { type: String },
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        isFeatured: { type: Boolean, default: false },
        orderCount: { type: Number, default: 0 },
        stock: { type: Number, default: null }, // null = unlimited
        tags: [{ type: String }],
    },
    { timestamps: true }
);

module.exports = mongoose.model('Product', ProductSchema);
