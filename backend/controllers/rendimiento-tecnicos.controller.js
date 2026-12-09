const { ejecutarConsulta } = require('../config/db');

function normalizarPeriodo(valor) {
  const texto = String(valor || '').trim();
  if (/^\d{4}-\d{2}$/.test(texto)) return texto;
  const ahora = new Date();
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
}

function limitesPeriodo(periodo) {
  const [anio, mes] = periodo.split('-').map(Number);
  const desde = `${anio}-${String(mes).padStart(2, '0')}-01`;
  const siguiente = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`;
  return { desde, siguiente };
}

async function resumenRendimiento(req, res) {
  try {
    const periodo = normalizarPeriodo(req.query.periodo);
    const { desde, siguiente } = limitesPeriodo(periodo);
    const rol = String(req.usuario?.rol || '').trim().toUpperCase();
    const idUsuario = Number(req.usuario?.id_usuario || 0);
    const filtroTecnico = rol === 'TECNICO' ? 'AND u.id_usuario = ?' : '';
    const params = [desde, siguiente, desde, siguiente, desde, siguiente, desde, siguiente, desde, siguiente, desde, siguiente, desde, siguiente];
    if (rol === 'TECNICO') params.push(idUsuario);

    const tecnicos = await ejecutarConsulta(`
      SELECT
        u.id_usuario AS id_tecnico,
        CONCAT(u.nombres, ' ', u.apellidos) AS tecnico,
        u.usuario,
        u.estado AS usuario_activo,
        COUNT(DISTINCT CASE WHEN s.fecha_registro >= ? AND s.fecha_registro < ? THEN s.id_servicio END) AS servicios_registrados,
        COUNT(DISTINCT CASE WHEN s.estado = 'FINALIZADO' AND s.fecha_atencion >= ? AND s.fecha_atencion < ? THEN s.id_servicio END) AS servicios_finalizados,
        COUNT(DISTINCT CASE WHEN s.estado = 'FINALIZADO' AND s.fecha_registro >= ? AND s.fecha_registro < ? AND s.fecha_atencion >= ? AND s.fecha_atencion < ? THEN s.id_servicio END) AS servicios_finalizados_cohorte,
        COUNT(DISTINCT CASE WHEN s.estado IN ('ASIGNADO','EN PROCESO') THEN s.id_servicio END) AS servicios_pendientes,
        COUNT(DISTINCT CASE WHEN s.estado = 'CANCELADO' AND s.fecha_registro >= ? AND s.fecha_registro < ? THEN s.id_servicio END) AS servicios_cancelados,
        CAST(ISNULL(AVG(CASE
          WHEN s.estado = 'FINALIZADO' AND s.fecha_atencion >= ? AND s.fecha_atencion < ?
          THEN CAST(DATEDIFF(MINUTE, s.fecha_registro, s.fecha_atencion) AS DECIMAL(18,2)) / 60.0
        END),0) AS DECIMAL(12,2)) AS horas_promedio_atencion,
        CAST(ISNULL(SUM(CASE WHEN v.fecha >= ? AND v.fecha < ? THEN v.total ELSE 0 END),0) AS DECIMAL(12,2)) AS total_facturado
      FROM Usuarios u
      INNER JOIN Roles r ON r.id_rol = u.id_rol AND UPPER(r.nombre_rol) = 'TECNICO'
      LEFT JOIN Servicios s ON s.id_tecnico = u.id_usuario
      LEFT JOIN Ventas v ON v.id_servicio = s.id_servicio
      WHERE 1=1 ${filtroTecnico}
      GROUP BY u.id_usuario, u.nombres, u.apellidos, u.usuario, u.estado
      ORDER BY servicios_finalizados DESC, total_facturado DESC, tecnico ASC
    `, params);

    tecnicos.forEach((t, i) => {
      const registrados = Number(t.servicios_registrados || 0);
      const finalizados = Number(t.servicios_finalizados_cohorte || 0);
      t.tasa_finalizacion = registrados > 0 ? Number(((finalizados / registrados) * 100).toFixed(2)) : 0;
      t.ranking = i + 1;
    });

    const totales = tecnicos.reduce((acc, t) => {
      acc.servicios_registrados += Number(t.servicios_registrados || 0);
      acc.servicios_finalizados += Number(t.servicios_finalizados || 0);
      acc.servicios_pendientes += Number(t.servicios_pendientes || 0);
      acc.servicios_cancelados += Number(t.servicios_cancelados || 0);
      acc.total_facturado += Number(t.total_facturado || 0);
      return acc;
    }, { servicios_registrados: 0, servicios_finalizados: 0, servicios_pendientes: 0, servicios_cancelados: 0, total_facturado: 0 });

    return res.json({ success: true, periodo, totales, tecnicos });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, mensaje: 'Error al generar el rendimiento de técnicos' });
  }
}

async function detalleTecnico(req, res) {
  try {
    const id = Number(req.params.id);
    const periodo = normalizarPeriodo(req.query.periodo);
    const { desde, siguiente } = limitesPeriodo(periodo);
    const rol = String(req.usuario?.rol || '').trim().toUpperCase();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, mensaje: 'ID de técnico inválido' });
    if (rol === 'TECNICO' && id !== Number(req.usuario.id_usuario)) return res.status(403).json({ success: false, mensaje: 'No autorizado para consultar otro técnico' });

    const servicios = await ejecutarConsulta(`
      SELECT s.id_servicio, s.descripcion, s.estado, s.fecha_registro, s.fecha_atencion,
             c.nombres_razon_social AS cliente,
             v.id_venta, v.total AS venta_total,
             CASE WHEN s.fecha_atencion IS NOT NULL THEN CAST(DATEDIFF(MINUTE,s.fecha_registro,s.fecha_atencion)/60.0 AS DECIMAL(12,2)) END AS horas_atencion
      FROM Servicios s
      INNER JOIN Clientes c ON c.id_cliente=s.id_cliente
      LEFT JOIN Ventas v ON v.id_servicio=s.id_servicio
      WHERE s.id_tecnico=?
        AND ((s.fecha_registro>=? AND s.fecha_registro<?) OR (s.fecha_atencion>=? AND s.fecha_atencion<?))
      ORDER BY COALESCE(s.fecha_atencion,s.fecha_registro) DESC
    `, [id, desde, siguiente, desde, siguiente]);

    return res.json({ success: true, periodo, id_tecnico: id, servicios });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, mensaje: 'Error al obtener el detalle del técnico' });
  }
}

module.exports = { resumenRendimiento, detalleTecnico };
