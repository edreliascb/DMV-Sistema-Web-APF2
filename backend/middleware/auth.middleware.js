const jwt = require('jsonwebtoken');
const { ejecutarConsulta } = require('../config/db');
const sesionComprobada = Symbol('dmvSesionComprobada');
let ultimoAvisoToken = 0;

function rechazar(res, mensaje = 'La sesión ha expirado. Inicia sesión nuevamente.') {
    return res.status(401).json({ success: false, mensaje });
}

// Comprueba la firma y el estado actual en SQL Server. No confía en el rol del navegador.
async function verificarToken(req, res, next) {
    const authorization = req.headers.authorization;
    if (typeof authorization !== 'string' || !/^Bearer [^\s]+$/.test(authorization)) {
        return rechazar(res, 'Token de acceso no proporcionado o inválido');
    }
    if (req[sesionComprobada] === authorization && req.usuario) return next();
    let decoded;
    try {
        decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (!decoded || !Number.isSafeInteger(Number(decoded.id_usuario)) || Number(decoded.id_usuario) <= 0 ||
            typeof decoded.usuario !== 'string' || typeof decoded.rol !== 'string' ||
            !Number.isFinite(decoded.exp) || decoded.exp <= Date.now() / 1000) throw new Error('JWT inválido');
    } catch (_) {
        const ahora = Date.now();
        if (ahora - ultimoAvisoToken >= 30000) {
            ultimoAvisoToken = ahora;
            console.warn('JWT rechazado: sesión inválida o vencida (avisos agrupados durante 30 s)');
        }
        return rechazar(res);
    }
    let filas;
    try {
        filas = await ejecutarConsulta(`SELECT u.id_usuario, u.usuario, u.estado, r.nombre_rol
            FROM Usuarios u INNER JOIN Roles r ON r.id_rol = u.id_rol
            WHERE u.id_usuario = ?`, [Number(decoded.id_usuario)]);
    } catch (_) {
        // No conceder acceso cuando no sea posible validar el estado de la cuenta.
        return res.status(503).json({success:false,mensaje:'No se pudo comprobar la sesión. Intenta nuevamente.'});
    }
    const actual = Array.isArray(filas) && filas.length === 1 ? filas[0] : null;
    if (!actual || !(actual.estado === true || actual.estado === 1) ||
        actual.usuario !== decoded.usuario || actual.nombre_rol !== decoded.rol ||
        Number(actual.id_usuario) !== Number(decoded.id_usuario)) return rechazar(res);
    req.usuario = {...decoded, id_usuario:Number(actual.id_usuario), usuario:actual.usuario, rol:actual.nombre_rol};
    req[sesionComprobada] = authorization;
    return next();
}

function permitirRoles(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.usuario) return rechazar(res, 'Usuario no autenticado');
        if (!rolesPermitidos.includes(req.usuario.rol)) return res.status(403).json({success:false,mensaje:'No tiene permisos para realizar esta operación'});
        return next();
    };
}
module.exports = { verificarToken, permitirRoles };
