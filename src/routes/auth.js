const express = require('express');
const router = express.Router();
const { register, login, getMe, updateProfile, changePassword, verifyEmail, resendVerification, googleLogin, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register',           register);
router.post('/login',              login);
router.post('/google',             googleLogin);
router.post('/forgot-password',    forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/me',                  protect, getMe);
router.put('/me',                  protect, updateProfile);
router.post('/change-password',    protect, changePassword);
router.get('/verify/:token',       verifyEmail);
router.post('/resend-verification', resendVerification);

module.exports = router;
