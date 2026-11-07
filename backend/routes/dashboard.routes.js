const express = require('express');

const router = express.Router();

const {
    obtenerResumenDashboard
} = require('../controllers/dashboard.controller');

const {
    verificarToken
} = require('../middleware/auth.middleware');

router.use(verificarToken);

router.get('/resumen', obtenerResumenDashboard);

module.exports = router;
