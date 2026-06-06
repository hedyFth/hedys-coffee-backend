const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const Review = require('../models/Review');
const DeliveryReview = require('../models/DeliveryReview');
const ChatMessage = require('../models/ChatMessage');

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const [
            totalOrdersToday,
            pendingOrders,
            preparingOrders,
            deliveryOrders,
            deliveredToday,
            cancelledOrders,
            totalRevenue,
            productsCount,
            deliveryUsersCount,
        ] = await Promise.all([
            Order.countDocuments({ createdAt: { $gte: today, $lt: tomorrow } }),
            Order.countDocuments({ status: 'EN_ATTENTE' }),
            Order.countDocuments({ status: 'EN_PREPARATION' }),
            Order.countDocuments({ status: 'EN_LIVRAISON' }),
            Order.countDocuments({ status: 'LIVREE', createdAt: { $gte: today, $lt: tomorrow } }),
            Order.countDocuments({ status: 'ANNULEE' }),
            Order.aggregate([
                { $match: { status: 'LIVREE' } },
                { $group: { _id: null, total: { $sum: '$totalPrice' } } },
            ]),
            Product.countDocuments({}),
            User.countDocuments({ role: 'DELIVERY', isActive: true }),
        ]);

        res.json({
            ordersToday: totalOrdersToday,
            pendingOrders,
            preparingOrders,
            deliveryOrders,
            deliveredToday,
            cancelledOrders,
            totalRevenue: totalRevenue[0]?.total || 0,
            activeProducts: productsCount,
            activeDeliveryUsers: deliveryUsersCount,
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/orders
const getAdminOrders = async (req, res, next) => {
    try {
        const { status, date, page = 1, limit = 20, search } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (date) {
            const d = new Date(date);
            const next = new Date(d);
            next.setDate(d.getDate() + 1);
            filter.createdAt = { $gte: d, $lt: next };
        }
        if (search) {
            filter.$or = [
                { orderCode: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } },
                { customerPhone: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [orders, total] = await Promise.all([
            Order.find(filter)
                .populate('assignedTo', 'name phone email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Order.countDocuments(filter),
        ]);

        res.json({ orders, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/orders/:id
const getAdminOrder = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('assignedTo', 'name phone email')
            .populate('customer', 'name email phone');
        if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });
        res.json({ order });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/admin/orders/:id — change status or assign livreur
const updateOrder = async (req, res, next) => {
    try {
        const { status, assignedTo } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });

        const validTransitions = {
            EN_ATTENTE: ['EN_PREPARATION', 'ANNULEE'],
            EN_PREPARATION: ['EN_LIVRAISON', 'ANNULEE'],
            EN_LIVRAISON: ['LIVREE', 'ANNULEE'],
            LIVREE: [],
            ANNULEE: [],
        };

        if (status) {
            if (!validTransitions[order.status].includes(status)) {
                return res.status(400).json({
                    message: `Transition invalide: ${order.status} → ${status}`,
                });
            }
            order.status = status;
            order.statusHistory.push({
                status,
                actorName: req.user.name,
                actor: req.user._id,
            });
            if (status === 'LIVREE') order.deliveredAt = new Date();
        }

        if (assignedTo !== undefined) {
            order.assignedTo = assignedTo || null;
        }

        await order.save();
        await order.populate('assignedTo', 'name phone email');

        // Emit real-time status update
        if (status) {
            const io = req.app.get('io');
            if (io) {
                const payload = { orderId: order._id.toString(), orderCode: order.orderCode, status };
                io.to(`order-${order._id}`).emit('order-status-update', payload);
                if (order.customer) {
                    io.to(`user-${order.customer}`).emit('order-status-update', payload);
                }
            }
        }

        res.json({ order });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/users
const getAllUsers = async (req, res, next) => {
    try {
        const { role, search, page = 1, limit = 10 } = req.query;
        const filter = {};
        if (role) filter.role = role;
        if (search) {
            filter.$or = [
                { name:  { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
            ];
        }
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [users, total] = await Promise.all([
            User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
            User.countDocuments(filter),
        ]);
        res.json({ users, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/users/delivery
const getDeliveryUsers = async (req, res, next) => {
    try {
        const users = await User.find({ role: 'DELIVERY' }).sort({ name: 1 });
        res.json({ users });
    } catch (err) {
        next(err);
    }
};

// POST /api/admin/users/delivery — create livreur account
const createDeliveryUser = async (req, res, next) => {
    try {
        const { name, email, password, phone } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Nom, email et mot de passe sont requis.' });
        }
        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(400).json({ message: 'Cet email est déjà utilisé.' });
        }
        const user = await User.create({ name, email, password, phone, role: 'DELIVERY' });
        res.status(201).json({ user });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/admin/users/:id — toggle isActive or update user
const toggleUserActive = async (req, res, next) => {
    try {
        const { isActive, name, phone, password } = req.body;

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

        if (isActive !== undefined) user.isActive = isActive;
        if (name !== undefined) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (password && password.trim().length >= 6) user.password = password;

        await user.save();
        res.json({ user });
    } catch (err) {
        next(err);
    }
};

// GET /api/admin/reviews — tous les avis avec info produit
const getAllReviews = async (req, res, next) => {
    try {
        const { search, rating, page = 1, limit = 10 } = req.query;
        const filter = {};
        if (rating) filter.rating = parseInt(rating);
        if (search) {
            filter.$or = [
                { customerName: { $regex: search, $options: 'i' } },
                { comment:      { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [reviews, total, allReviews] = await Promise.all([
            Review.find(filter)
                .populate('product', 'name image')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Review.countDocuments(filter),
            Review.find({}, 'rating'),
        ]);

        const avgGlobal = allReviews.length
            ? (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1)
            : null;
        const byRating = [5, 4, 3, 2, 1].reduce((acc, n) => {
            acc[n] = allReviews.filter(r => r.rating === n).length;
            return acc;
        }, {});

        res.json({
            reviews,
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            stats: { total: allReviews.length, avgGlobal, byRating },
        });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/admin/users/:id — supprimer définitivement un utilisateur et toutes ses données
const deleteUser = async (req, res, next) => {
    try {
        if (req.params.id === req.user._id.toString()) {
            return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte.' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

        const userId = user._id;

        // 1. Trouver toutes les commandes du client
        const userOrders = await Order.find({ customer: userId }, '_id');
        const orderIds = userOrders.map(o => o._id);

        // 2. Supprimer les messages de chat liés à ces commandes
        if (orderIds.length > 0) {
            await ChatMessage.deleteMany({ order: { $in: orderIds } });
        }

        // 3. Supprimer les avis livraison liés à ces commandes (ou faits par le client)
        await DeliveryReview.deleteMany({
            $or: [
                { order: { $in: orderIds } },
                { customer: userId },
            ],
        });

        // 4. Supprimer les avis produits du client
        await Review.deleteMany({ customer: userId });

        // 5. Supprimer les commandes du client
        await Order.deleteMany({ customer: userId });

        // 6. Supprimer l'utilisateur lui-même
        await User.findByIdAndDelete(userId);

        res.json({
            message: 'Utilisateur et toutes ses données supprimés avec succès.',
            deleted: {
                orders: orderIds.length,
            },
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getDashboard,
    getAdminOrders,
    getAdminOrder,
    updateOrder,
    getAllUsers,
    getDeliveryUsers,
    createDeliveryUser,
    toggleUserActive,
    deleteUser,
    getAllReviews,
};
