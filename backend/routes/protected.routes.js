const express = require('express');

const router = express.Router();


const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


/* =========================================================
   PERFIL DEL USUARIO AUTENTICADO
   ========================================================= */

router.get(
    '/perfil',

    verificarToken,

    (req, res) => {

        res.status(200).json({

            success: true,

            mensaje:
                'Acceso autorizado',

            usuario: {

                id_usuario:
                    req.usuario.id_usuario,

                usuario:
                    req.usuario.usuario,

                rol:
                    req.usuario.rol

            }

        });

    }
);


/* =========================================================
   RUTA EXCLUSIVA PARA ADMINISTRADOR
   ========================================================= */

router.get(
    '/admin',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    (req, res) => {

        res.status(200).json({

            success: true,

            mensaje:
                'Bienvenido al área de administración',

            usuario:
                req.usuario.usuario,

            rol:
                req.usuario.rol

        });

    }
);


/* =========================================================
   RUTA PARA ADMINISTRADOR O VENTAS
   ========================================================= */

router.get(
    '/ventas',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    (req, res) => {

        res.status(200).json({

            success: true,

            mensaje:
                'Acceso autorizado al módulo de ventas',

            usuario:
                req.usuario.usuario,

            rol:
                req.usuario.rol

        });

    }
);


/* =========================================================
   RUTA PARA ADMINISTRADOR O TÉCNICO
   ========================================================= */

router.get(
    '/tecnico',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'TECNICO'
    ),

    (req, res) => {

        res.status(200).json({

            success: true,

            mensaje:
                'Acceso autorizado al módulo técnico',

            usuario:
                req.usuario.usuario,

            rol:
                req.usuario.rol

        });

    }
);


module.exports = router;