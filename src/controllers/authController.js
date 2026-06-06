const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
};

// POST /api/auth/register
const register = async (req, res, next) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Nom, email et mot de passe sont requis.' });
        }

        const trimmedName = name.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (trimmedName.length < 2) {
            return res.status(400).json({ message: 'Le nom doit contenir au moins 2 caractères.' });
        }

        if (!EMAIL_REGEX.test(trimmedEmail)) {
            return res.status(400).json({ message: 'Adresse email invalide.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères.' });
        }

        const existing = await User.findOne({ email: trimmedEmail });
        if (existing) {
            return res.status(400).json({ message: 'Cet email est déjà utilisé.' });
        }

        const user = await User.create({
            name: trimmedName,
            email: trimmedEmail,
            password,
            phone: phone ? phone.trim() : undefined,
            role: 'CUSTOMER',
            isVerified: true,
            isActive: true,
        });

        const token = signToken(user._id);
        res.status(201).json({
            message: 'Compte créé avec succès.',
            token,
            user,
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/auth/verify/:token
const verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.params;

        const user = await User.findOne({
            verificationToken: token,
            verificationTokenExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Lien de vérification invalide ou expiré.' });
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpires = undefined;
        await user.save();

        // Auto-login after verification
        const jwtToken = signToken(user._id);

        res.json({
            message: 'Email vérifié avec succès ! Votre compte est maintenant actif.',
            token: jwtToken,
            user,
        });
    } catch (err) {
        next(err);
    }
};

// POST /api/auth/resend-verification
const resendVerification = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email requis.' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'Aucun compte avec cet email.' });
        }
        if (user.isVerified) {
            return res.status(400).json({ message: 'Ce compte est déjà vérifié.' });
        }

        // Generate new token
        const verificationToken = crypto.randomBytes(32).toString('hex');
        user.verificationToken = verificationToken;
        user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.save();

        await sendVerificationEmail(email, verificationToken);

        res.json({ message: 'Email de vérification renvoyé.' });
    } catch (err) {
        next(err);
    }
};

// POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email et mot de passe requis.' });
        }

        const trimmedEmail = email.trim().toLowerCase();

        if (!EMAIL_REGEX.test(trimmedEmail)) {
            return res.status(400).json({ message: 'Adresse email invalide.' });
        }

        const user = await User.findOne({ email: trimmedEmail });
        if (!user) {
            return res.status(401).json({ message: 'Identifiants invalides.' });
        }
        if (!user.isActive) {
            return res.status(403).json({
                message: 'Votre compte a été désactivé par l\'administrateur.',
                code: 'ACCOUNT_DISABLED',
            });
        }

        // Check if user registered with Google (no password)
        if (!user.password) {
            return res.status(400).json({ message: 'Ce compte utilise la connexion Google. Utilisez le bouton Google.' });
        }

        const isValid = await user.comparePassword(password);
        if (!isValid) {
            return res.status(401).json({ message: 'Identifiants invalides.' });
        }

        const token = signToken(user._id);
        res.json({ token, user });
    } catch (err) {
        next(err);
    }
};

// POST /api/auth/google
const googleLogin = async (req, res, next) => {
    try {
        const { credential, googleUserInfo } = req.body;

        let email, name, googleId;

        if (googleUserInfo && googleUserInfo.sub && googleUserInfo.email) {
            // Flow 1: Frontend sent already-fetched Google userInfo (access_token flow)
            email    = googleUserInfo.email;
            name     = googleUserInfo.name;
            googleId = googleUserInfo.sub;
        } else if (credential) {
            // Flow 2: Frontend sent Google ID token (One Tap / GSI)
            const { OAuth2Client } = require('google-auth-library');
            const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
            let payload;
            try {
                const ticket = await client.verifyIdToken({
                    idToken: credential,
                    audience: process.env.GOOGLE_CLIENT_ID,
                });
                payload = ticket.getPayload();
            } catch (err) {
                return res.status(401).json({ message: 'Token Google invalide.' });
            }
            email    = payload.email;
            name     = payload.name;
            googleId = payload.sub;
        } else {
            return res.status(400).json({ message: 'Données Google manquantes.' });
        }

        // Find or create user
        let user = await User.findOne({ $or: [{ googleId }, { email }] });

        if (user) {
            if (!user.googleId) {
                user.googleId = googleId;
                user.isVerified = true;
                await user.save();
            }
        } else {
            user = await User.create({
                name,
                email,
                googleId,
                role: 'CUSTOMER',
                isVerified: true,
                isActive: true,
            });
        }

        if (!user.isActive) {
            return res.status(403).json({ message: 'Compte désactivé.', code: 'ACCOUNT_DISABLED' });
        }

        const token = signToken(user._id);
        res.json({ token, user });
    } catch (err) {
        next(err);
    }
};



// GET /api/auth/me
const getMe = async (req, res) => {
    res.json({ user: req.user });
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email requis.' });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });

        // Security: always return the same message to avoid email enumeration
        const genericMsg = 'Si cet email est associé à un compte, vous recevrez un lien de réinitialisation.';

        if (!user) {
            return res.json({ message: genericMsg });
        }

        // Google-only account has no password to reset
        if (!user.password && user.googleId) {
            return res.status(400).json({
                message: 'Ce compte utilise la connexion Google. Aucun mot de passe à réinitialiser.',
            });
        }

        // Generate a secure random token
        const crypto = require('crypto');
        const token = crypto.randomBytes(32).toString('hex');

        user.resetPasswordToken   = token;
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await user.save();

        // Try to send email — if SMTP fails, log the link to console (dev mode fallback)
        const { sendPasswordResetEmail } = require('../utils/mailer');
        try {
            await sendPasswordResetEmail(user.email, token);
        } catch (emailErr) {
            const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            const resetUrl = `${baseUrl}/reset-password/${token}`;
            console.error('\n❌ [SMTP Error]', emailErr.message);
            console.log('\n╔══════════════════════════════════════════════════════╗');
            console.log('║  🔑 PASSWORD RESET — SMTP FAILED, use link below   ║');
            console.log('╠══════════════════════════════════════════════════════╣');
            console.log(`║  To      : ${user.email}`);
            console.log(`║  Link    : ${resetUrl}`);
            console.log('╚══════════════════════════════════════════════════════╝\n');
            // Don't throw — token is saved, user can still reset via direct link
        }

        res.json({ message: genericMsg });
    } catch (err) {
        next(err);
    }
};


// POST /api/auth/reset-password/:token
const resetPassword = async (req, res, next) => {
    try {
        const { token } = req.params;
        const { newPassword } = req.body;

        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères.' });
        }

        // Find user with a valid (non-expired) token
        const user = await User.findOne({
            resetPasswordToken:   token,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Lien de réinitialisation invalide ou expiré.' });
        }

        // Update password and clear reset fields
        user.password             = newPassword;
        user.resetPasswordToken   = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.json({ message: 'Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.' });
    } catch (err) {
        next(err);
    }
};

// PUT /api/auth/me — update profile (name, phone, address)
const updateProfile = async (req, res, next) => {
    try {
        const { name, phone, address } = req.body;
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

        if (name !== undefined) {
            const trimmed = name.trim();
            if (trimmed.length < 2) {
                return res.status(400).json({ message: 'Le nom doit contenir au moins 2 caractères.' });
            }
            user.name = trimmed;
        }
        if (phone !== undefined) user.phone = phone.trim() || undefined;
        if (address !== undefined) user.address = address.trim() || undefined;

        await user.save();
        res.json({ message: 'Profil mis à jour.', user });
    } catch (err) {
        next(err);
    }
};

// POST /api/auth/change-password
const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Mot de passe actuel et nouveau sont requis.' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
        }

        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

        // Google-only users cannot change password
        if (!user.password && user.googleId) {
            return res.status(400).json({ message: 'Ce compte utilise Google. Aucun mot de passe à modifier.' });
        }

        const isValid = await user.comparePassword(currentPassword);
        if (!isValid) {
            return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({ message: 'Le nouveau mot de passe doit être différent.' });
        }

        user.password = newPassword;
        await user.save();

        res.json({ message: 'Mot de passe modifié avec succès.' });
    } catch (err) {
        next(err);
    }
};

module.exports = { register, login, getMe, updateProfile, changePassword, verifyEmail, resendVerification, googleLogin, forgotPassword, resetPassword };
