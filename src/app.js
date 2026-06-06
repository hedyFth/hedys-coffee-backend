const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const deliveryRoutes = require('./routes/delivery');
const reviewRoutes = require('./routes/reviews');
const { errorHandler } = require('./middleware/errorHandler');
const setupSocket = require('./socket');

const app = express();
const httpServer = createServer(app);

// Socket.io — allow any origin in dev
const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
});
app.set('io', io);
setupSocket(io);

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/reviews', reviewRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Coffee Shop API is running' });
});

// Error handler
app.use(errorHandler);

// Connect to MongoDB then start server
const PORT = process.env.PORT || 5000;

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB');
        httpServer.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
        });
        httpServer.on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`⚠️  Port ${PORT} is already in use. Trying port ${PORT + 1}...`);
                httpServer.listen(PORT + 1, () => {
                    console.log(`🚀 Server running on http://localhost:${PORT + 1}`);
                });
            } else {
                throw err;
            }
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    });

module.exports = app;
