const express = require('express');
const router = express.Router();
const {
    createOrder,
    trackOrder,
    getMyOrders,
    getMyOrder,
    cancelMyOrder,
} = require('../controllers/orderController');
const { createDeliveryReview, getMyDeliveryReview } = require('../controllers/deliveryReviewController');
const { protect } = require('../middleware/auth');
const Order = require('../models/Order');
const ChatMessage = require('../models/ChatMessage');

// Create order (authenticated — req.user required)
router.post('/', protect, createOrder);
router.get('/track', trackOrder);

// Customer (authenticated)
router.get('/my', protect, getMyOrders);
router.get('/my/:id', protect, getMyOrder);
router.post('/my/:id/cancel', protect, cancelMyOrder);

// Delivery reviews (customer)
router.get('/my/:orderId/review', protect, getMyDeliveryReview);
router.post('/my/:orderId/review', protect, createDeliveryReview);

// Chat history — accessible to the order's customer, its assigned livreur, or an admin
router.get('/chat/:orderId', protect, async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.orderId).select('customer assignedTo');
        if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });

        const userId = req.user._id.toString();
        const isOwner = order.customer?.toString() === userId;
        const isLivreur = order.assignedTo?.toString() === userId;
        const isAdmin = req.user.role === 'ADMIN';

        if (!isOwner && !isLivreur && !isAdmin) {
            return res.status(403).json({ message: 'Accès refusé.' });
        }

        const messages = await ChatMessage.find({ order: req.params.orderId }).sort({ createdAt: 1 });
        res.json({ messages });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
