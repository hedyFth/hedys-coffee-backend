const express = require('express');
const router = express.Router();
const { protect, requireRole } = require('../middleware/auth');
const { getAvailableOrders, claimOrder, getDeliveryOrders, updateDeliveryStatus } = require('../controllers/deliveryController');
const Order = require('../models/Order');
const ChatMessage = require('../models/ChatMessage');

router.use(protect, requireRole('DELIVERY'));

// IMPORTANT: /orders/available must be before /orders/:id to avoid param conflict
router.get('/orders/available', getAvailableOrders);
router.patch('/orders/:id/claim', claimOrder);
router.get('/orders', getDeliveryOrders);
router.patch('/orders/:id/status', updateDeliveryStatus);

// Chat history for a specific order (livreur must be assigned to it)
router.get('/orders/:id/chat', async (req, res, next) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, assignedTo: req.user._id }).select('_id');
        if (!order) return res.status(404).json({ message: 'Commande non trouvée ou non assignée.' });

        const messages = await ChatMessage.find({ order: req.params.id }).sort({ createdAt: 1 });
        res.json({ messages });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
