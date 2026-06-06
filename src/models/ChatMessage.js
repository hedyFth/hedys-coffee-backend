const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema(
    {
        order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
        sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        senderName: { type: String, required: true },
        senderRole: { type: String, enum: ['CUSTOMER', 'DELIVERY', 'ADMIN'], required: true },
        message: { type: String, required: true, maxlength: 1000 },
    },
    { timestamps: true }
);

ChatMessageSchema.index({ order: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);
