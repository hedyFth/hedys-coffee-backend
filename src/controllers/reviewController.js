const Review = require('../models/Review');
const Product = require('../models/Product');

// GET /api/reviews/:productId — public
const getProductReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find({ product: req.params.productId })
            .sort({ createdAt: -1 })
            .select('customerName rating comment createdAt');

        // Compute average rating
        const count = reviews.length;
        const average = count > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;

        res.json({ reviews, average: Math.round(average * 10) / 10, count });
    } catch (err) {
        next(err);
    }
};

// POST /api/reviews/:productId — authenticated
const createReview = async (req, res, next) => {
    try {
        const { rating, comment } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'La note doit être entre 1 et 5.' });
        }

        // Check product exists
        const product = await Product.findById(req.params.productId);
        if (!product) {
            return res.status(404).json({ message: 'Produit non trouvé.' });
        }

        // Check if user already reviewed this product
        const existing = await Review.findOne({
            product: req.params.productId,
            customer: req.user._id,
        });
        if (existing) {
            return res.status(400).json({ message: 'Vous avez déjà donné votre avis sur ce produit.' });
        }

        const review = await Review.create({
            product: req.params.productId,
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

// DELETE /api/reviews/:id — author or admin
const deleteReview = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ message: 'Avis non trouvé.' });
        }

        // Only author or admin can delete
        if (review.customer.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Accès refusé.' });
        }

        await Review.findByIdAndDelete(req.params.id);
        res.json({ message: 'Avis supprimé.' });
    } catch (err) {
        next(err);
    }
};

module.exports = { getProductReviews, createReview, deleteReview };
