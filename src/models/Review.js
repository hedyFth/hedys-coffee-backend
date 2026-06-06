const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
    {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        customerName: { type: String, required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, default: '' },
    },
    { timestamps: true }
);

// One review per customer per product
ReviewSchema.index({ product: 1, customer: 1 }, { unique: true });

module.exports = mongoose.model('Review', ReviewSchema);
