const Product = require('../models/Product');
const Category = require('../models/Category');
const path = require('path');

// ─── PUBLIC ──────────────────────────────────────────────────────────────────

// GET /api/products
const getProducts = async (req, res, next) => {
    try {
        const { category, search, featured, page = 1, limit = 20 } = req.query;
        const filter = {};

        if (category) filter.category = category;
        if (featured) filter.isFeatured = true;
        if (search) filter.name = { $regex: search, $options: 'i' };

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate('category', 'name slug')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Product.countDocuments(filter),
        ]);

        res.json({ products, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/products/:id
const getProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id).populate('category', 'name slug');
        if (!product) {
            return res.status(404).json({ message: 'Produit non trouvé.' });
        }
        res.json({ product });
    } catch (err) {
        next(err);
    }
};

// ─── ADMIN ───────────────────────────────────────────────────────────────────

// GET /api/admin/products
const adminGetProducts = async (req, res, next) => {
    try {
        const { category, search, page = 1, limit = 20 } = req.query;
        const filter = {};
        if (category) filter.category = category;
        if (search) filter.name = { $regex: search, $options: 'i' };

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate('category', 'name slug')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Product.countDocuments(filter),
        ]);

        res.json({ products, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        next(err);
    }
};

// POST /api/admin/products
const createProduct = async (req, res, next) => {
    try {
        const { name, description, price, category, stock, tags } = req.body;
        const image = req.file ? `/uploads/${req.file.filename}` : null;

        const product = await Product.create({
            name,
            description,
            price: parseFloat(price),
            category,
            image,
            stock: stock ? parseInt(stock) : null,
            tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim())) : [],
        });

        await product.populate('category', 'name slug');
        res.status(201).json({ product });
    } catch (err) {
        next(err);
    }
};

// PUT /api/admin/products/:id
const updateProduct = async (req, res, next) => {
    try {
        const { name, description, price, category, stock, tags } = req.body;
        const update = {};

        if (name !== undefined) update.name = name;
        if (description !== undefined) update.description = description;
        if (price !== undefined) update.price = parseFloat(price);
        if (category !== undefined) update.category = category;
        if (stock !== undefined) update.stock = stock ? parseInt(stock) : null;
        if (tags !== undefined)
            update.tags = Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim());
        if (req.file) update.image = `/uploads/${req.file.filename}`;

        const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true }).populate(
            'category',
            'name slug'
        );

        if (!product) return res.status(404).json({ message: 'Produit non trouvé.' });
        res.json({ product });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/admin/products/:id
const deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ message: 'Produit non trouvé.' });
        res.json({ message: 'Produit supprimé.' });
    } catch (err) {
        next(err);
    }
};

// ─── CATEGORIES (ADMIN) ───────────────────────────────────────────────────────

const adminGetCategories = async (req, res, next) => {
    try {
        const categories = await Category.find().sort({ order: 1, name: 1 });
        res.json({ categories });
    } catch (err) {
        next(err);
    }
};

const createCategory = async (req, res, next) => {
    try {
        const { name, description, order } = req.body;
        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        const image = req.file ? `/uploads/${req.file.filename}` : null;

        const category = await Category.create({ name, slug, description, image, order: order || 0 });
        res.status(201).json({ category });
    } catch (err) {
        next(err);
    }
};

const updateCategory = async (req, res, next) => {
    try {
        const { name, description, order, isActive } = req.body;
        const update = {};
        if (name !== undefined) {
            update.name = name;
            update.slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        }
        if (description !== undefined) update.description = description;
        if (order !== undefined) update.order = parseInt(order);
        if (isActive !== undefined) update.isActive = isActive === 'true' || isActive === true;
        if (req.file) update.image = `/uploads/${req.file.filename}`;

        const category = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!category) return res.status(404).json({ message: 'Catégorie non trouvée.' });
        res.json({ category });
    } catch (err) {
        next(err);
    }
};

const deleteCategory = async (req, res, next) => {
    try {
        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) return res.status(404).json({ message: 'Catégorie non trouvée.' });
        res.json({ message: 'Catégorie supprimée.' });
    } catch (err) {
        next(err);
    }
};

// PUBLIC GET /api/categories
const getCategories = async (req, res, next) => {
    try {
        const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });
        res.json({ categories });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getProducts,
    getProduct,
    adminGetProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    adminGetCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategories,
};
