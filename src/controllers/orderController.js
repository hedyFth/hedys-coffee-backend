const Order = require('../models/Order');
const Product = require('../models/Product');
const { generateOrderCode } = require('../utils/generateOrderCode');
const { sendOrderConfirmationEmail } = require('../utils/mailer');

// POST /api/orders — create order (guest or auth)
const createOrder = async (req, res, next) => {
    try {
        const { customerName, customerPhone, customerEmail, deliveryType, address, items, notes, paymentMethod, paymentDetails } = req.body;

        if (!customerName || !customerPhone) {
            return res.status(400).json({ message: 'Nom et téléphone sont requis.' });
        }
        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Le panier est vide.' });
        }
        if (deliveryType === 'LIVRAISON' && !address) {
            return res.status(400).json({ message: 'Adresse de livraison requise.' });
        }

        // Validate card details when paying online
        if (paymentMethod === 'ONLINE') {
            if (!paymentDetails || !paymentDetails.cardType || !paymentDetails.cardNumber || !paymentDetails.cardHolderName || !paymentDetails.expiryMonth || !paymentDetails.expiryYear || !paymentDetails.cvv) {
                return res.status(400).json({ message: 'Les informations de carte sont requises pour le paiement en ligne.' });
            }
            if (!['VISA', 'BANCAIRE'].includes(paymentDetails.cardType)) {
                return res.status(400).json({ message: 'Type de carte invalide. Choisissez VISA ou BANCAIRE.' });
            }
        }

        // Validate products and compute prices
        const orderItems = [];
        let subtotal = 0;

        for (const item of items) {
            const product = await Product.findById(item.productId);
            if (!product) {
                return res.status(400).json({ message: `Produit "${item.name || item.productId}" non disponible.` });
            }
            const itemSubtotal = product.price * item.qty;
            subtotal += itemSubtotal;
            orderItems.push({
                product: product._id,
                name: product.name,
                price: product.price,
                qty: item.qty,
                notes: item.notes || '',
                image: product.image,
            });
        }

        const deliveryFee = deliveryType === 'LIVRAISON' ? 5 : 0; // 5 DT default delivery fee
        const totalPrice = subtotal + deliveryFee;
        const orderCode = generateOrderCode();

        // Build payment details (store only last 4 digits for security)
        let sanitizedPaymentDetails = null;
        if (paymentMethod === 'ONLINE' && paymentDetails) {
            sanitizedPaymentDetails = {
                cardType: paymentDetails.cardType,
                cardHolderName: paymentDetails.cardHolderName,
                cardLastFour: paymentDetails.cardNumber.slice(-4),
                expiryMonth: paymentDetails.expiryMonth,
                expiryYear: paymentDetails.expiryYear,
            };
        }

        const order = await Order.create({
            orderCode,
            customer: req.user._id,
            customerName,
            customerPhone,
            customerEmail,
            deliveryType: deliveryType || 'LIVRAISON',
            address,
            deliveryFee,
            items: orderItems,
            subtotal,
            totalPrice,
            paymentMethod: paymentMethod || 'CASH',
            paymentDetails: sanitizedPaymentDetails,
            notes,
            status: 'EN_ATTENTE',
            statusHistory: [{ status: 'EN_ATTENTE', actorName: 'Système' }],
        });

        // Update orderCount and recalculate featured products (async, non-blocking)
        updateFeaturedProducts(items).catch((err) =>
            console.error('Featured recalculation error:', err.message)
        );

        // Send confirmation email (async, non-blocking)
        if (customerEmail) {
            sendOrderConfirmationEmail(customerEmail, order).catch((err) =>
                console.error('Order confirmation email error:', err.message)
            );
        }

        res.status(201).json({
            message: 'Commande créée avec succès.',
            orderCode: order.orderCode,
            orderId: order._id,
            totalPrice: order.totalPrice,
            estimatedTime: '30-45 minutes',
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/orders/track?code= — authenticated customer tracks their own order
const trackOrder = async (req, res, next) => {
    try {
        const { code } = req.query;
        if (!code) {
            return res.status(400).json({ message: 'Code de commande requis.' });
        }

        const order = await Order.findOne({
            orderCode: code.toUpperCase(),
            customer: req.user._id,
        })
            .populate('assignedTo', 'name phone')
            .select('-__v');

        if (!order) {
            return res.status(404).json({ message: 'Commande non trouvée ou vous n\'êtes pas autorisé à la consulter.' });
        }

        res.json({ order });
    } catch (err) {
        next(err);
    }
};

// GET /api/orders/my — customer history
const getMyOrders = async (req, res, next) => {
    try {
        const { page = 1, limit = 5 } = req.query;
        const filter = { customer: req.user._id };
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [orders, total] = await Promise.all([
            Order.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .select('orderCode status totalPrice createdAt items deliveryType'),
            Order.countDocuments(filter),
        ]);
        res.json({ orders, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/orders/my/:id
const getMyOrder = async (req, res, next) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, customer: req.user._id }).populate(
            'assignedTo',
            'name phone'
        );
        if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });
        res.json({ order });
    } catch (err) {
        next(err);
    }
};

// POST /api/orders/my/:id/cancel — customer cancels own order (only if EN_ATTENTE)
const cancelMyOrder = async (req, res, next) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
        if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });

        if (order.status !== 'EN_ATTENTE') {
            return res.status(400).json({
                message: 'Impossible d\'annuler une commande déjà en cours de préparation ou de livraison.',
            });
        }

        order.status = 'ANNULEE';
        order.statusHistory.push({ status: 'ANNULEE', actorName: req.user.name, actor: req.user._id });
        await order.save();
        res.json({ message: 'Commande annulée.', order });
    } catch (err) {
        next(err);
    }
};

// Increment orderCount for each ordered product, then mark top 6 as featured
const FEATURED_COUNT = 6;

const updateFeaturedProducts = async (items) => {
    await Promise.all(
        items.map((item) =>
            Product.findByIdAndUpdate(item.productId, { $inc: { orderCount: item.qty } })
        )
    );

    const top = await Product.find({}, '_id').sort({ orderCount: -1 }).limit(FEATURED_COUNT);
    const topIds = top.map((p) => p._id.toString());

    await Promise.all([
        Product.updateMany({ _id: { $in: topIds } }, { isFeatured: true }),
        Product.updateMany({ _id: { $nin: topIds } }, { isFeatured: false }),
    ]);
};

module.exports = { createOrder, trackOrder, getMyOrders, getMyOrder, cancelMyOrder };
