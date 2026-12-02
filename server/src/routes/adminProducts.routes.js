const { Router } = require('express');
const {
  listar,
  obtener,
  crear,
  actualizar,
  cambiarActivo,
} = require('../controllers/adminProducts.controller');

const router = Router();

router.get('/', listar);
router.get('/:id', obtener);
router.post('/', crear);
router.put('/:id', actualizar);
router.patch('/:id/activo', cambiarActivo);

module.exports = router;