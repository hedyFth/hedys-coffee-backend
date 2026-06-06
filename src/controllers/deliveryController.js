const Order = require('../models/Order');

// GET /api/delivery/orders/available — unassigned orders ready to be claimed
const getAvailableOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({
            assignedTo: null,
            status: { $in: ['EN_ATTENTE', 'EN_PREPARATION'] },
            deliveryType: 'LIVRAISON',
        })
            .sort({ createdAt: 1 }) // oldest first (FIFO)
            .select('orderCode customerName address status items totalPrice createdAt notes deliveryFee');

        res.json({ orders });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/delivery/orders/:id/claim — livreur self-assigns an available order
const claimOrder = async (req, res, next) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            assignedTo: null,
            status: { $in: ['EN_ATTENTE', 'EN_PREPARATION'] },
            deliveryType: 'LIVRAISON',
        });

        if (!order) {
            return res.status(404).json({
                message: 'Commande non disponible (déjà prise ou introuvable).',
            });
        }

        order.assignedTo = req.user._id;

        // Auto-advance from EN_ATTENTE → EN_PREPARATION when livreur claims it
        if (order.status === 'EN_ATTENTE') {
            order.status = 'EN_PREPARATION';
            order.statusHistory.push({
                status: 'EN_PREPARATION',
                actor: req.user._id,
                actorName: req.user.name,
            });
        }

        order.statusHistory.push({
            status: `ASSIGNEE_LIVREUR:${req.user.name}`,
            actor: req.user._id,
            actorName: req.user.name,
        });

        await order.save();

        // Notify the customer in real-time
        const io = req.app.get('io');
        if (io && order.customer) {
            io.to(`user-${order.customer}`).emit('order-status-update', {
                orderId: order._id.toString(),
                orderCode: order.orderCode,
                status: order.status,
            });
        }

        res.json({ order });
    } catch (err) {
        next(err);
    }
};

// GET /api/delivery/orders — assigned to the logged-in livreur
const getDeliveryOrders = async (req, res, next) => {
    try {
        const { status } = req.query;
        const filter = { assignedTo: req.user._id };
        if (status) {
            filter.status = status;
        } else {
            // Show active deliveries by default (exclude delivered and cancelled)
            filter.status = { $in: ['EN_PREPARATION', 'EN_LIVRAISON'] };
        }

        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .select('orderCode customerName customerPhone address status items totalPrice createdAt notes statusHistory');

        res.json({ orders });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/delivery/orders/:id/status
const updateDeliveryStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const order = await Order.findOne({ _id: req.params.id, assignedTo: req.user._id });

        if (!order) {
            return res.status(404).json({ message: 'Commande non trouvée ou non assignée.' });
        }

        // Livreur can only transition to specific statuses
        const allowed = {
            EN_PREPARATION: ['EN_LIVRAISON'],
            EN_LIVRAISON: ['LIVREE'],
        };

        if (!allowed[order.status] || !allowed[order.status].includes(status)) {
            return res.status(400).json({
                message: `Transition non autorisée: ${order.status} → ${status}`,
            });
        }

        order.status = status;
        order.statusHistory.push({
            status,
            actor: req.user._id,
            actorName: req.user.name,
        });

        if (status === 'LIVREE') {
            order.deliveredAt = new Date();
        }

        await order.save();

        // Emit real-time status update to the order room and the customer
        const io = req.app.get('io');
        if (io) {
            const payload = { orderId: order._id.toString(), orderCode: order.orderCode, status };
            io.to(`order-${order._id}`).emit('order-status-update', payload);
            if (order.customer) {
                io.to(`user-${order.customer}`).emit('order-status-update', payload);
            }
        }

        res.json({ order });
    } catch (err) {
        next(err);
    }
};

module.exports = { getAvailableOrders, claimOrder, getDeliveryOrders, updateDeliveryStatus };
