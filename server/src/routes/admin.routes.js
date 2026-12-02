const { Router } = require('express');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const adminProductsRoutes = require('./adminProducts.routes');
const adminStockRoutes = require('./adminStock.routes');
const adminOrdersRoutes = require('./adminOrders.routes');

const router = Router();

// Todas las rutas /api/admin/* exigen sesión de administrador
router.use(verifyToken, verifyAdmin);

router.get('/me', (req, res) => {
  res.json({ user: req.user });
});

router.use('/products', adminProductsRoutes);
router.use('/stock', adminStockRoutes);
router.use('/orders', adminOrdersRoutes);

module.exports = router;