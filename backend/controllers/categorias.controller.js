const { ejecutarConsulta } = require('../config/db');

function texto(valor, max = 150) {
    return String(valor ?? '').trim().slice(0, max);
}

async function listarCategorias(req, res) {
    try {
        const buscar = `%${texto(req.query.buscar, 100)}%`;
        const filas = await ejecutarConsulta(`
            SELECT
                c.id_categoria,
                c.nombre,
                c.descripcion,
                c.estado,
                COUNT(p.id_producto) AS productos_asociados,
                SUM(CASE WHEN p.estado = 1 THEN 1 ELSE 0 END) AS productos_activos
            FROM Categorias c
            LEFT JOIN Productos p ON p.id_categoria = c.id_categoria
            WHERE c.nombre LIKE ? OR ISNULL(c.descripcion,'') LIKE ?
            GROUP BY c.id_categoria, c.nombre, c.descripcion, c.estado
            ORDER BY c.estado DESC, c.nombre ASC
        `, [buscar, buscar]);

        return res.json({ success: true, cantidad: filas.length, categorias: filas });
    } catch (error) {
        console.error('Error listando categorías:', error.message || error);
        return res.status(500).json({ success: false, mensaje: 'Error al obtener las categorías' });
    }
}

async function crearCategoria(req, res) {
    try {
        const nombre = texto(req.body.nombre, 100);
        const descripcion = texto(req.body.descripcion, 250) || null;

        if (nombre.length < 2) {
            return res.status(400).json({ success: false, mensaje: 'El nombre de la categoría debe tener al menos 2 caracteres' });
        }

        const duplicada = await ejecutarConsulta(`
            SELECT id_categoria
            FROM Categorias
            WHERE UPPER(LTRIM(RTRIM(nombre))) = UPPER(?)
        `, [nombre]);

        if (duplicada.length) {
            return res.status(409).json({ success: false, mensaje: 'Ya existe una categoría con ese nombre' });
        }

        const creada = await ejecutarConsulta(`
            INSERT INTO Categorias (nombre, descripcion, estado)
            OUTPUT INSERTED.id_categoria
            VALUES (?, ?, 1)
        `, [nombre, descripcion]);

        return res.status(201).json({
            success: true,
            mensaje: 'Categoría registrada correctamente',
            id_categoria: Number(creada[0].id_categoria)
        });
    } catch (error) {
        console.error('Error creando categoría:', error.message || error);
        return res.status(500).json({ success: false, mensaje: 'Error al registrar la categoría' });
    }
}

async function actualizarCategoria(req, res) {
    try {
        const id = Number(req.params.id);
        const nombre = texto(req.body.nombre, 100);
        const descripcion = texto(req.body.descripcion, 250) || null;
        const estado = req.body.estado === false || Number(req.body.estado) === 0 ? 0 : 1;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de categoría inválido' });
        }
        if (nombre.length < 2) {
            return res.status(400).json({ success: false, mensaje: 'El nombre de la categoría debe tener al menos 2 caracteres' });
        }

        const duplicada = await ejecutarConsulta(`
            SELECT id_categoria
            FROM Categorias
            WHERE UPPER(LTRIM(RTRIM(nombre))) = UPPER(?)
              AND id_categoria <> ?
        `, [nombre, id]);
        if (duplicada.length) {
            return res.status(409).json({ success: false, mensaje: 'Ya existe otra categoría con ese nombre' });
        }

        const existe = await ejecutarConsulta(`SELECT id_categoria FROM Categorias WHERE id_categoria = ?`, [id]);
        if (!existe.length) {
            return res.status(404).json({ success: false, mensaje: 'Categoría no encontrada' });
        }

        await ejecutarConsulta(`
            UPDATE Categorias
            SET nombre = ?, descripcion = ?, estado = ?
            WHERE id_categoria = ?
        `, [nombre, descripcion, estado, id]);

        return res.json({ success: true, mensaje: 'Categoría actualizada correctamente' });
    } catch (error) {
        console.error('Error actualizando categoría:', error.message || error);
        return res.status(500).json({ success: false, mensaje: 'Error al actualizar la categoría' });
    }
}

async function cambiarEstadoCategoria(req, res) {
    try {
        const id = Number(req.params.id);
        const activar = Boolean(req.body.activar);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de categoría inválido' });
        }

        const existe = await ejecutarConsulta(`SELECT id_categoria, nombre FROM Categorias WHERE id_categoria = ?`, [id]);
        if (!existe.length) {
            return res.status(404).json({ success: false, mensaje: 'Categoría no encontrada' });
        }

        await ejecutarConsulta(`UPDATE Categorias SET estado = ? WHERE id_categoria = ?`, [activar ? 1 : 0, id]);
        return res.json({
            success: true,
            mensaje: activar ? 'Categoría activada correctamente' : 'Categoría desactivada correctamente'
        });
    } catch (error) {
        console.error('Error cambiando estado de categoría:', error.message || error);
        return res.status(500).json({ success: false, mensaje: 'Error al cambiar el estado de la categoría' });
    }
}

module.exports = {
    listarCategorias,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria
};
