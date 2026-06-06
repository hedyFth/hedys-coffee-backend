const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return res.status(400).json({ message: `${field} déjà utilisé.` });
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ message: messages.join(', ') });
    }

    // Cast error (invalid ObjectId)
    if (err.name === 'CastError') {
        return res.status(400).json({ message: 'ID invalide.' });
    }

    res.status(err.status || 500).json({
        message: err.message || 'Erreur interne du serveur.',
    });
};

module.exports = { errorHandler };
