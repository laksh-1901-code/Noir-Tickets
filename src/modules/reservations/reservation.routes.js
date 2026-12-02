const router = require('express').Router();
const ctrl = require('./reservation.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireRole = require('../../middleware/requireRole');

router.use(requireAuth);
router.post('/', ctrl.create);
router.get('/mine', ctrl.mine); // keep above '/:id'
router.get('/', requireRole('admin'), ctrl.all);
router.get('/:id', ctrl.getOne);
router.put('/:id/cancel', ctrl.cancel);

module.exports = router;
