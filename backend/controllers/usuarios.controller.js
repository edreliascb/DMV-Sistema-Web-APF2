const bcrypt = require('bcrypt');

const {
    ejecutarConsulta
} = require('../config/db');


const ROLES_PERMITIDOS = [
    'ADMINISTRADOR',
    'VENTAS',
    'TECNICO',
    'CAJA'
];


function idValido(valor) {

    const id = Number(valor);

    return Number.isInteger(id) && id > 0
        ? id
        : null;

}


function correoValido(correo) {

    if (!correo) {
        return true;
    }

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        .test(String(correo).trim());

}


/* =========================================================
   LISTAR ROLES ACTIVOS
   ========================================================= */

async function listarRoles(req, res) {

    try {

        const roles =
            await ejecutarConsulta(
                `
                SELECT
                    id_rol,
                    nombre_rol,
                    descripcion,
                    estado
                FROM Roles
                WHERE estado = 1
                  AND nombre_rol IN (?, ?, ?, ?)
                ORDER BY id_rol
                `,
                ROLES_PERMITIDOS
            );

        return res.status(200).json({
            success: true,
            cantidad: roles.length,
            roles
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener los roles'
        });

    }

}


/* =========================================================
   LISTAR / BUSCAR USUARIOS
   ========================================================= */

async function listarUsuarios(req, res) {

    try {

        const buscar =
            String(req.query.buscar || '').trim();

        const texto = `%${buscar}%`;

        const usuarios =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario,
                    u.id_rol,
                    u.nombres,
                    u.apellidos,
                    u.correo,
                    u.usuario,
                    u.estado,
                    u.fecha_registro,
                    r.nombre_rol
                FROM Usuarios u
                INNER JOIN Roles r
                    ON r.id_rol = u.id_rol
                WHERE
                    u.usuario LIKE ?
                    OR u.nombres LIKE ?
                    OR u.apellidos LIKE ?
                    OR ISNULL(u.correo, '') LIKE ?
                    OR r.nombre_rol LIKE ?
                ORDER BY u.id_usuario DESC
                `,
                [
                    texto,
                    texto,
                    texto,
                    texto,
                    texto
                ]
            );

        return res.status(200).json({
            success: true,
            cantidad: usuarios.length,
            usuarios
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener los usuarios'
        });

    }

}


/* =========================================================
   OBTENER USUARIO
   ========================================================= */

async function obtenerUsuario(req, res) {

    try {

        const id = idValido(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de usuario inválido'
            });
        }

        const resultado =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario,
                    u.id_rol,
                    u.nombres,
                    u.apellidos,
                    u.correo,
                    u.usuario,
                    u.estado,
                    u.fecha_registro,
                    r.nombre_rol
                FROM Usuarios u
                INNER JOIN Roles r
                    ON r.id_rol = u.id_rol
                WHERE u.id_usuario = ?
                `,
                [id]
            );

        if (resultado.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.status(200).json({
            success: true,
            usuario: resultado[0]
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener el usuario'
        });

    }

}


/* =========================================================
   REGISTRAR USUARIO
   ========================================================= */

async function registrarUsuario(req, res) {

    try {

        const {
            nombres,
            apellidos,
            correo,
            usuario,
            password,
            id_rol
        } = req.body || {};

        const rolId = idValido(id_rol);
        const username = String(usuario || '').trim();
        const nombre = String(nombres || '').trim();
        const apellido = String(apellidos || '').trim();
        const email = String(correo || '').trim();
        const clave = String(password || '');

        if (
            !nombre ||
            !apellido ||
            !username ||
            !clave ||
            !rolId
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Nombres, apellidos, usuario, contraseña y rol son obligatorios'
            });
        }

        if (username.length < 4 || username.length > 80) {
            return res.status(400).json({
                success: false,
                mensaje: 'El usuario debe tener entre 4 y 80 caracteres'
            });
        }

        if (clave.length < 8) {
            return res.status(400).json({
                success: false,
                mensaje: 'La contraseña debe tener al menos 8 caracteres'
            });
        }

        if (!correoValido(email)) {
            return res.status(400).json({
                success: false,
                mensaje: 'El correo no tiene un formato válido'
            });
        }

        const rol =
            await ejecutarConsulta(
                `
                SELECT id_rol, nombre_rol
                FROM Roles
                WHERE id_rol = ?
                  AND estado = 1
                `,
                [rolId]
            );

        if (
            rol.length === 0 ||
            !ROLES_PERMITIDOS.includes(rol[0].nombre_rol)
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Rol inválido o inactivo'
            });
        }

        const existente =
            await ejecutarConsulta(
                `
                SELECT id_usuario
                FROM Usuarios
                WHERE usuario = ?
                `,
                [username]
            );

        if (existente.length > 0) {
            return res.status(409).json({
                success: false,
                mensaje: 'Ya existe un usuario con ese nombre de acceso'
            });
        }

        const passwordHash =
            await bcrypt.hash(clave, 12);

        await ejecutarConsulta(
            `
            INSERT INTO Usuarios
            (
                id_rol,
                nombres,
                apellidos,
                correo,
                usuario,
                password_hash,
                estado
            )
            VALUES (?, ?, ?, ?, ?, ?, 1)
            `,
            [
                rolId,
                nombre,
                apellido,
                email || null,
                username,
                passwordHash
            ]
        );

        return res.status(201).json({
            success: true,
            mensaje: 'Usuario registrado correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al registrar el usuario'
        });

    }

}


/* =========================================================
   ACTUALIZAR USUARIO
   ========================================================= */

async function actualizarUsuario(req, res) {

    try {

        const id = idValido(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de usuario inválido'
            });
        }

        const {
            nombres,
            apellidos,
            correo,
            usuario,
            id_rol
        } = req.body || {};

        const rolId = idValido(id_rol);
        const username = String(usuario || '').trim();
        const nombre = String(nombres || '').trim();
        const apellido = String(apellidos || '').trim();
        const email = String(correo || '').trim();

        if (
            !nombre ||
            !apellido ||
            !username ||
            !rolId
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Nombres, apellidos, usuario y rol son obligatorios'
            });
        }

        if (!correoValido(email)) {
            return res.status(400).json({
                success: false,
                mensaje: 'El correo no tiene un formato válido'
            });
        }

        const actual =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario,
                    u.id_rol,
                    r.nombre_rol
                FROM Usuarios u
                INNER JOIN Roles r
                    ON r.id_rol = u.id_rol
                WHERE u.id_usuario = ?
                `,
                [id]
            );

        if (actual.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        const rol =
            await ejecutarConsulta(
                `
                SELECT id_rol, nombre_rol
                FROM Roles
                WHERE id_rol = ?
                  AND estado = 1
                `,
                [rolId]
            );

        if (
            rol.length === 0 ||
            !ROLES_PERMITIDOS.includes(rol[0].nombre_rol)
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Rol inválido o inactivo'
            });
        }

        if (
            Number(req.usuario.id_usuario) === id &&
            rol[0].nombre_rol !== 'ADMINISTRADOR'
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'No puede quitarse a sí mismo el rol de administrador'
            });
        }

        const duplicado =
            await ejecutarConsulta(
                `
                SELECT id_usuario
                FROM Usuarios
                WHERE usuario = ?
                  AND id_usuario <> ?
                `,
                [username, id]
            );

        if (duplicado.length > 0) {
            return res.status(409).json({
                success: false,
                mensaje: 'Ya existe otro usuario con ese nombre de acceso'
            });
        }

        await ejecutarConsulta(
            `
            UPDATE Usuarios
            SET
                id_rol = ?,
                nombres = ?,
                apellidos = ?,
                correo = ?,
                usuario = ?
            WHERE id_usuario = ?
            `,
            [
                rolId,
                nombre,
                apellido,
                email || null,
                username,
                id
            ]
        );

        return res.status(200).json({
            success: true,
            mensaje: 'Usuario actualizado correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al actualizar el usuario'
        });

    }

}


/* =========================================================
   ACTIVAR / DESACTIVAR USUARIO
   ========================================================= */

async function cambiarEstadoUsuario(req, res) {

    try {

        const id = idValido(req.params.id);
        const estado = req.body?.estado;

        if (!id || ![true, false, 1, 0].includes(estado)) {
            return res.status(400).json({
                success: false,
                mensaje: 'Datos de estado inválidos'
            });
        }

        const estadoBit = estado === true || estado === 1
            ? 1
            : 0;

        if (
            Number(req.usuario.id_usuario) === id &&
            estadoBit === 0
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'No puede desactivar su propia cuenta'
            });
        }

        const existente =
            await ejecutarConsulta(
                `
                SELECT id_usuario
                FROM Usuarios
                WHERE id_usuario = ?
                `,
                [id]
            );

        if (existente.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        await ejecutarConsulta(
            `
            UPDATE Usuarios
            SET estado = ?
            WHERE id_usuario = ?
            `,
            [estadoBit, id]
        );

        return res.status(200).json({
            success: true,
            mensaje: estadoBit
                ? 'Usuario activado correctamente'
                : 'Usuario desactivado correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al cambiar el estado del usuario'
        });

    }

}


/* =========================================================
   RESTABLECER CONTRASEÑA
   ========================================================= */

async function restablecerPassword(req, res) {

    try {

        const id = idValido(req.params.id);
        const password = String(req.body?.password || '');

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de usuario inválido'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                mensaje: 'La nueva contraseña debe tener al menos 8 caracteres'
            });
        }

        const existente =
            await ejecutarConsulta(
                `
                SELECT id_usuario
                FROM Usuarios
                WHERE id_usuario = ?
                `,
                [id]
            );

        if (existente.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        const passwordHash =
            await bcrypt.hash(password, 12);

        await ejecutarConsulta(
            `
            UPDATE Usuarios
            SET password_hash = ?
            WHERE id_usuario = ?
            `,
            [passwordHash, id]
        );

        return res.status(200).json({
            success: true,
            mensaje: 'Contraseña restablecida correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al restablecer la contraseña'
        });

    }

}


module.exports = {
    listarRoles,
    listarUsuarios,
    obtenerUsuario,
    registrarUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario,
    restablecerPassword
};
