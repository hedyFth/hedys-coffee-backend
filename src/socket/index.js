const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');

module.exports = (io) => {
    // Authenticate socket connections via JWT
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (token) {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const user = await User.findById(decoded.id).select('name role isActive');
                if (user && user.isActive) {
                    socket.user = user;
                }
            }
        } catch {
            // Invalid token — allow unauthenticated connections (no user features)
        }
        next();
    });

    io.on('connection', (socket) => {
        // Auto-join user-specific room for global notifications
        if (socket.user) {
            socket.join(`user-${socket.user._id}`);
        }

        // Join an order's chat room
        socket.on('join-order', (orderId) => {
            if (orderId) socket.join(`order-${orderId}`);
        });

        // Leave an order's chat room
        socket.on('leave-order', (orderId) => {
            if (orderId) socket.leave(`order-${orderId}`);
        });

        // Handle chat message
        socket.on('send-message', async ({ orderId, message }) => {
            if (!socket.user || !orderId || !message?.trim()) return;

            try {
                const msg = await ChatMessage.create({
                    order: orderId,
                    sender: socket.user._id,
                    senderName: socket.user.name,
                    senderRole: socket.user.role,
                    message: message.trim().slice(0, 1000),
                });

                const payload = {
                    _id: msg._id.toString(),
                    order: orderId,
                    senderId: socket.user._id.toString(),
                    senderName: msg.senderName,
                    senderRole: msg.senderRole,
                    message: msg.message,
                    createdAt: msg.createdAt,
                };

                io.to(`order-${orderId}`).emit('new-message', payload);

                // Also notify participant user rooms (for in-app notifications when not in chat)
                const Order = require('../models/Order');
                const order = await Order.findById(orderId).select('customer assignedTo').lean();
                if (order) {
                    if (order.customer && order.customer.toString() !== socket.user._id.toString()) {
                        io.to(`user-${order.customer}`).emit('new-message', payload);
                    }
                    if (order.assignedTo && order.assignedTo.toString() !== socket.user._id.toString()) {
                        io.to(`user-${order.assignedTo}`).emit('new-message', payload);
                    }
                }
            } catch (err) {
                console.error('[Socket] Chat save error:', err.message);
            }
        });

        // Typing indicator
        socket.on('typing', ({ orderId, typing }) => {
            if (!orderId) return;
            socket.to(`order-${orderId}`).emit('typing', {
                senderName: socket.user?.name || '...',
                typing: !!typing,
            });
        });
    });
};
