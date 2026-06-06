const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String }, // optional for Google users
        phone: { type: String, trim: true },
        role: {
            type: String,
            enum: ['ADMIN', 'DELIVERY', 'CUSTOMER'],
            default: 'CUSTOMER',
        },
        isActive: { type: Boolean, default: true },
        address: { type: String },
        // Email verification
        isVerified: { type: Boolean, default: false },
        verificationToken: { type: String },
        verificationTokenExpires: { type: Date },
        // Google OAuth
        googleId: { type: String, default: null },
        // Password reset
        resetPasswordToken:   { type: String },
        resetPasswordExpires: { type: Date },
    },
    { timestamps: true }
);

// Hash password before save
UserSchema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Compare password
UserSchema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields from JSON output
UserSchema.set('toJSON', {
    transform: function (doc, ret) {
        delete ret.password;
        delete ret.verificationToken;
        delete ret.verificationTokenExpires;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpires;
        return ret;
    },
});

module.exports = mongoose.model('User', UserSchema);
