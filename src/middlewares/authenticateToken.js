const jwt = require('jsonwebtoken');

// Accepts "Authorization: <token>" (historical format) and "Authorization: Bearer <token>"
function authenticateToken(req, res, next) {
    const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).send({ error: 'Access denied' });

    try {
        jwt.verify(token, process.env.API_SECRET_KEY, { algorithms: ['HS256'] });
    } catch {
        return res.status(403).send({ error: 'Invalid token' });
    }
    next();
}

module.exports = authenticateToken;
