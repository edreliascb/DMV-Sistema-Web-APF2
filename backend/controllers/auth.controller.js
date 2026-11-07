const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const {
    ejecutarConsulta
} = require('../config/db');

const {
    registrarAuditoria
} = require('../services/auditoria.service');


/* =========================================================
   LOGIN
   ========================================================= */

async function login(req, res) {

    try {

        const {
            usuario,
            password
        } = req.body || {};


        /* =================================================
           VALIDAR CAMPOS
           ================================================= */

        if (!usuario || !password) {

            registrarAuditoria({
                usuario: usuario ? String(usuario).trim() : null,
                modulo: 'AUTENTICACION',
                accion: 'LOGIN FALLIDO',
                metodo: 'POST',
                ruta: '/api/auth/login',
                detalle: 'Solicitud de login incompleta',
                codigo_http: 400,
                ip: req.ip,
                user_agent: req.headers['user-agent']
            });

            return res.status(400).json({
                success: false,
                mensaje: 'Usuario y contraseña son obligatorios'
            });

        }


        if (!process.env.JWT_SECRET) {

            console.error(
                'JWT_SECRET no está configurado en el archivo .env'
            );

            return res.status(500).json({
                success: false,
                mensaje: 'Error interno del servidor'
            });

        }


        /* =================================================
           BUSCAR USUARIO
           ================================================= */

        const usuarios =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario,
                    u.nombres,
                    u.apellidos,
                    u.correo,
                    u.usuario,
                    u.password_hash,
                    u.estado,
                    r.id_rol,
                    r.nombre_rol

                FROM Usuarios u

                INNER JOIN Roles r
                    ON r.id_rol = u.id_rol

                WHERE u.usuario = ?
                `,
                [
                    String(usuario).trim()
                ]
            );


        /* =================================================
           USUARIO NO EXISTE
           ================================================= */

        if (!usuarios || usuarios.length === 0) {

            registrarAuditoria({
                usuario: String(usuario).trim(),
                modulo: 'AUTENTICACION',
                accion: 'LOGIN FALLIDO',
                metodo: 'POST',
                ruta: '/api/auth/login',
                detalle: 'Credenciales inválidas',
                codigo_http: 401,
                ip: req.ip,
                user_agent: req.headers['user-agent']
            });

            return res.status(401).json({
                success: false,
                mensaje: 'Usuario o contraseña incorrectos'
            });

        }


        const user = usuarios[0];


        /* =================================================
           VERIFICAR ESTADO
           ================================================= */

        if (!user.estado) {

            registrarAuditoria({
                id_usuario: user.id_usuario,
                usuario: user.usuario,
                rol: user.nombre_rol,
                modulo: 'AUTENTICACION',
                accion: 'LOGIN BLOQUEADO',
                metodo: 'POST',
                ruta: '/api/auth/login',
                detalle: 'Intento de acceso con usuario deshabilitado',
                codigo_http: 403,
                ip: req.ip,
                user_agent: req.headers['user-agent']
            });

            return res.status(403).json({
                success: false,
                mensaje: 'El usuario se encuentra deshabilitado'
            });

        }


        /* =================================================
           COMPARAR CONTRASEÑA BCRYPT
           ================================================= */

        const passwordCorrecto =
            await bcrypt.compare(
                String(password),
                user.password_hash
            );


        if (!passwordCorrecto) {

            registrarAuditoria({
                id_usuario: user.id_usuario,
                usuario: user.usuario,
                rol: user.nombre_rol,
                modulo: 'AUTENTICACION',
                accion: 'LOGIN FALLIDO',
                metodo: 'POST',
                ruta: '/api/auth/login',
                detalle: 'Credenciales inválidas',
                codigo_http: 401,
                ip: req.ip,
                user_agent: req.headers['user-agent']
            });

            return res.status(401).json({
                success: false,
                mensaje: 'Usuario o contraseña incorrectos'
            });

        }


        /* =================================================
           GENERAR JWT
           ================================================= */

        const token = jwt.sign(
            {
                id_usuario:
                    user.id_usuario,

                usuario:
                    user.usuario,

                rol:
                    user.nombre_rol
            },

            process.env.JWT_SECRET,

            {
                expiresIn:
                    process.env.JWT_EXPIRES_IN || '8h'
            }
        );


        /* =================================================
           RESPUESTA
           ================================================= */

        console.log('');
        console.log(
            `✅ Inicio de sesión: ${user.usuario}`
        );


        registrarAuditoria({
            id_usuario: user.id_usuario,
            usuario: user.usuario,
            rol: user.nombre_rol,
            modulo: 'AUTENTICACION',
            accion: 'LOGIN EXITOSO',
            metodo: 'POST',
            ruta: '/api/auth/login',
            detalle: 'Inicio de sesión correcto',
            codigo_http: 200,
            ip: req.ip,
            user_agent: req.headers['user-agent']
        });


        return res.status(200).json({

            success: true,

            mensaje:
                'Inicio de sesión correcto',

            token,

            usuario: {

                id_usuario:
                    user.id_usuario,

                nombres:
                    user.nombres,

                apellidos:
                    user.apellidos,

                correo:
                    user.correo,

                usuario:
                    user.usuario,

                rol:
                    user.nombre_rol
            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ Error general durante el login'
        );

        console.error(
            error.message || error
        );


        return res.status(500).json({
            success: false,
            mensaje: 'Error interno del servidor'
        });

    }

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {
    login
};
