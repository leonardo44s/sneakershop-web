const { Router } = require('express');
const { listarStock, actualizarStock } = require('../controllers/adminStock.controller');

const router = Router();

router.get('/', listarStock);
router.put('/:productId', actualizarStock);

module.exports = router;