const { Router } = require('express');
const {
  listarPedidos,
  obtenerPedido,
  cambiarEstado,
} = require('../controllers/adminOrders.controller');

const router = Router();

router.get('/', listarPedidos);
router.get('/:id', obtenerPedido);
router.patch('/:id/estado', cambiarEstado);

module.exports = router;