const jwt = require('jsonwebtoken');


/* =========================================================
   VERIFICAR TOKEN JWT
   ========================================================= */

function verificarToken(req, res, next) {

    try {

        const authorization =
            req.headers.authorization;


        /* =================================================
           VERIFICAR QUE EXISTA AUTHORIZATION
           ================================================= */

        if (!authorization) {

            return res.status(401).json({
                success: false,
                mensaje: 'Token de acceso no proporcionado'
            });

        }


        /* =================================================
           FORMATO BEARER TOKEN
           ================================================= */

        const partes =
            authorization.split(' ');


        if (
            partes.length !== 2 ||
            partes[0] !== 'Bearer'
        ) {

            return res.status(401).json({
                success: false,
                mensaje: 'Formato de token inválido'
            });

        }


        const token =
            partes[1];


        /* =================================================
           VERIFICAR JWT
           ================================================= */

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );


        /* =================================================
           GUARDAR INFORMACIÓN DEL USUARIO
           ================================================= */

        req.usuario = decoded;


        next();


    } catch (error) {

        console.log('');
        console.log('❌ Token inválido o expirado');


        if (error.name === 'TokenExpiredError') {

            return res.status(401).json({
                success: false,
                mensaje: 'La sesión ha expirado'
            });

        }


        return res.status(401).json({
            success: false,
            mensaje: 'Token inválido'
        });

    }

}


/* =========================================================
   VERIFICAR ROLES
   ========================================================= */

function permitirRoles(...rolesPermitidos) {

    return (req, res, next) => {

        if (!req.usuario) {

            return res.status(401).json({
                success: false,
                mensaje: 'Usuario no autenticado'
            });

        }


        if (
            !rolesPermitidos.includes(
                req.usuario.rol
            )
        ) {

            return res.status(403).json({
                success: false,
                mensaje:
                    'No tiene permisos para realizar esta operación'
            });

        }


        next();

    };

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {
    verificarToken,
    permitirRoles
};