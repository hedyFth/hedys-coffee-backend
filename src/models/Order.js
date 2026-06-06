const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    notes: { type: String }, // "sans sucre", "extra shot", etc.
    image: { type: String },
});

const StatusHistorySchema = new mongoose.Schema({
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String },
});

const PaymentDetailsSchema = new mongoose.Schema({
    cardType: { type: String, enum: ['VISA', 'BANCAIRE'], required: true },
    cardHolderName: { type: String, required: true },
    cardLastFour: { type: String, required: true, minlength: 4, maxlength: 4 },
    expiryMonth: { type: String, required: true },
    expiryYear: { type: String, required: true },
});

const OrderSchema = new mongoose.Schema(
    {
        orderCode: { type: String, required: true, unique: true },
        // Customer info (guest or registered)
        customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        customerName: { type: String, required: true },
        customerPhone: { type: String, required: true },
        customerEmail: { type: String },
        // Delivery info
        deliveryType: { type: String, enum: ['LIVRAISON', 'RETRAIT'], default: 'LIVRAISON' },
        address: { type: String },
        deliveryFee: { type: Number, default: 0 },
        // Order details
        items: [OrderItemSchema],
        subtotal: { type: Number, required: true },
        totalPrice: { type: Number, required: true },
        paymentMethod: {
            type: String,
            enum: ['CASH', 'ONLINE'],
            default: 'CASH',
        },
        paymentDetails: { type: PaymentDetailsSchema, default: null },
        notes: { type: String }, // general order notes
        // Status
        status: {
            type: String,
            enum: ['EN_ATTENTE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE'],
            default: 'EN_ATTENTE',
        },
        statusHistory: [StatusHistorySchema],
        // Delivery
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        deliveredAt: { type: Date },
        deliveryProof: { type: String }, // photo URL (optional)
    },
    { timestamps: true }
);

module.exports = mongoose.model('Order', OrderSchema);
