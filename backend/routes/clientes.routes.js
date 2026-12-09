const express = require('express');

const router =
    express.Router();


const {

    listarClientes,
    obtenerCliente,
    obtenerHistorialCliente,
    registrarCliente,
    actualizarCliente,
    desactivarCliente

} = require(
    '../controllers/clientes.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   LISTAR / BUSCAR CLIENTES
   ========================================================= */

router.get(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarClientes

);


/* =========================================================
   HISTORIAL 360° DEL CLIENTE
   ========================================================= */
router.get(
    '/:id/historial',
    verificarToken,
    permitirRoles('ADMINISTRADOR','VENTAS','CAJA'),
    obtenerHistorialCliente
);


/* =========================================================
   OBTENER CLIENTE
   ========================================================= */

router.get(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    obtenerCliente

);


/* =========================================================
   REGISTRAR CLIENTE
   ========================================================= */

router.post(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    registrarCliente

);


/* =========================================================
   ACTUALIZAR CLIENTE
   ========================================================= */

router.put(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    actualizarCliente

);


/* =========================================================
   DESACTIVAR CLIENTE
   ========================================================= */

router.delete(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    desactivarCliente

);



/* Paso 7: eliminar definitivamente solo clientes sin referencias, ADMINISTRADOR. */
router.delete('/:id/permanente', verificarToken, permitirRoles('ADMINISTRADOR'),
    require('../controllers/clientes-eliminar.controller').eliminarClienteDefinitivamente);

/* Paso 8: volver a ACTIVAR un cliente inactivo - solo ADMINISTRADOR. */
router.patch('/:id/activar', verificarToken, permitirRoles('ADMINISTRADOR'),
    require('../controllers/clientes-reactivar.controller').reactivarCliente);
module.exports = router;