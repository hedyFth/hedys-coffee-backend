const { v4: uuidv4 } = require('uuid');

/**
 * Generates a short, readable order code like "CS-A3F2B1"
 */
const generateOrderCode = () => {
    const code = uuidv4().replace(/-/g, '').toUpperCase().substring(0, 6);
    return `CS-${code}`;
};

module.exports = { generateOrderCode };
