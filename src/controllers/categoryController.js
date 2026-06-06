const Category = require('../models/Category');

// GET /api/categories (public)
const getCategories = async (req, res, next) => {
    try {
        const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });
        res.json({ categories });
    } catch (err) {
        next(err);
    }
};

module.exports = { getCategories };
