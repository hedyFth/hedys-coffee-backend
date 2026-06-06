const mongoose = require('mongoose');

const DeliveryReviewSchema = new mongoose.Schema(
    {
        order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
        livreur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        livreurName: { type: String, required: true },
        customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        customerName: { type: String, required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, default: '' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('DeliveryReview', DeliveryReviewSchema);
