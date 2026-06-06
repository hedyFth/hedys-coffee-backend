const express = require('express');
const router = express.Router();
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

const {
    getDashboard,
    getAdminOrders,
    getAdminOrder,
    updateOrder,
    getDeliveryUsers,
    createDeliveryUser,
    toggleUserActive,
    getAllUsers,
    deleteUser,
    getAllReviews,
} = require('../controllers/adminController');
const { getLivreurReviews } = require('../controllers/deliveryReviewController');

const {
    adminGetProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    adminGetCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} = require('../controllers/productController');

// All admin routes require ADMIN role
router.use(protect, requireRole('ADMIN'));

// Dashboard
router.get('/dashboard', getDashboard);

// Products
router.get('/products', adminGetProducts);
router.post('/products', upload.single('image'), createProduct);
router.put('/products/:id', upload.single('image'), updateProduct);
router.delete('/products/:id', deleteProduct);

// Categories
router.get('/categories', adminGetCategories);
router.post('/categories', upload.single('image'), createCategory);
router.put('/categories/:id', upload.single('image'), updateCategory);
router.delete('/categories/:id', deleteCategory);

// Orders
router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrder);
router.patch('/orders/:id', updateOrder);

// Users / Livreurs
router.get('/users', getAllUsers);
router.get('/users/delivery', getDeliveryUsers);
router.post('/users/delivery', createDeliveryUser);
router.patch('/users/:id', toggleUserActive);
router.delete('/users/:id', deleteUser);

// Product reviews
router.get('/reviews', getAllReviews);

// Delivery reviews (avis sur livreurs)
router.get('/livreurs/:livreurId/reviews', getLivreurReviews);

module.exports = router;
