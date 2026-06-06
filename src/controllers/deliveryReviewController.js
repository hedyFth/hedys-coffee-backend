const DeliveryReview = require('../models/DeliveryReview');
const Order = require('../models/Order');

// POST /api/orders/my/:orderId/review
const createDeliveryReview = async (req, res, next) => {
    try {
        const { rating, comment } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'La note doit être entre 1 et 5.' });
        }

        const order = await Order.findOne({
            _id: req.params.orderId,
            customer: req.user._id,
        }).populate('assignedTo', 'name');

        if (!order) {
            return res.status(404).json({ message: 'Commande non trouvée.' });
        }
        if (order.status !== 'LIVREE') {
            return res.status(400).json({ message: 'Vous ne pouvez noter le livreur que pour une commande livrée.' });
        }
        if (!order.assignedTo) {
            return res.status(400).json({ message: 'Aucun livreur assigné à cette commande.' });
        }

        const existing = await DeliveryReview.findOne({ order: req.params.orderId });
        if (existing) {
            return res.status(400).json({ message: 'Vous avez déjà noté le livreur pour cette commande.' });
        }

        const review = await DeliveryReview.create({
            order: order._id,
            livreur: order.assignedTo._id,
            livreurName: order.assignedTo.name,
            customer: req.user._id,
            customerName: req.user.name,
            rating,
            comment: comment || '',
        });

        res.status(201).json({ message: 'Avis ajouté avec succès.', review });
    } catch (err) {
        next(err);
    }
};

// GET /api/orders/my/:orderId/review
const getMyDeliveryReview = async (req, res, next) => {
    try {
        const review = await DeliveryReview.findOne({ order: req.params.orderId });
        res.json({ review: review || null });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/livreurs/:livreurId/reviews
const getLivreurReviews = async (req, res, next) => {
    try {
        const reviews = await DeliveryReview.find({ livreur: req.params.livreurId })
            .sort({ createdAt: -1 })
            .select('customerName rating comment createdAt');

        const count = reviews.length;
        const average = count > 0
            ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
            : 0;

        res.json({ reviews, average, count });
    } catch (err) {
        next(err);
    }
};

module.exports = { createDeliveryReview, getMyDeliveryReview, getLivreurReviews };
