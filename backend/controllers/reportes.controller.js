const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarEsquemaInventario
} = require('../services/inventario.service');

function fechaValida(valor) {
    return !valor || /^\d{4}-\d{2}-\d{2}$/.test(valor);
}

function filtroFecha(campo, desde, hasta) {
    const condiciones = [];
    const parametros = [];

    if (desde) {
        condiciones.push(`CAST(${campo} AS DATE) >= ?`);
        parametros.push(desde);
    }

    if (hasta) {
        condiciones.push(`CAST(${campo} AS DATE) <= ?`);
        parametros.push(hasta);
    }

    return {
        sql: condiciones.length
            ? ` WHERE ${condiciones.join(' AND ')}`
            : '',
        parametros
    };
}

function validarPeriodo(desde, hasta) {
    if (!fechaValida(desde) || !fechaValida(hasta)) {
        return 'Formato de fecha inválido. Use YYYY-MM-DD.';
    }

    if (desde && hasta && desde > hasta) {
        return 'La fecha inicial no puede ser mayor que la fecha final.';
    }

    return null;
}

async function obtenerDatosReporte(desde = '', hasta = '') {
    await asegurarEsquemaInventario();

    const fVentas = filtroFecha('v.fecha', desde, hasta);
    const fCompras = filtroFecha('c.fecha', desde, hasta);
    const fCaja = filtroFecha('m.fecha', desde, hasta);
    const fServicios = filtroFecha('s.fecha_registro', desde, hasta);

    const [
        ventasResumen,
        comprasResumen,
        cajaResumen,
        inventarioResumen,
        topProductos,
        stockBajo,
        serviciosEstados,
        ventasRecientes,
        comprasRecientes
    ] = await Promise.all([
        ejecutarConsulta(`
            SELECT
                COUNT(*) AS cantidad,
                ISNULL(SUM(v.total), 0) AS total
            FROM Ventas v
            ${fVentas.sql}
        `, fVentas.parametros),

        ejecutarConsulta(`
            SELECT
                COUNT(*) AS cantidad,
                ISNULL(SUM(c.total), 0) AS total
            FROM Compras c
            ${fCompras.sql}
        `, fCompras.parametros),

        ejecutarConsulta(`
            SELECT
                ISNULL(SUM(CASE WHEN m.tipo_movimiento = 'INGRESO' THEN m.monto ELSE 0 END), 0) AS ingresos,
                ISNULL(SUM(CASE WHEN m.tipo_movimiento = 'EGRESO' THEN m.monto ELSE 0 END), 0) AS egresos
            FROM MovimientosCaja m
            ${fCaja.sql}
        `, fCaja.parametros),

        ejecutarConsulta(`
            SELECT
                COUNT(*) AS productos,
                ISNULL(SUM(stock), 0) AS unidades_stock,
                ISNULL(SUM(CASE WHEN stock <= stock_minimo THEN 1 ELSE 0 END), 0) AS productos_stock_bajo
            FROM Productos
            WHERE estado = 1
        `),

        ejecutarConsulta(`
            SELECT TOP 10
                p.codigo,
                p.nombre,
                SUM(dv.cantidad) AS cantidad_vendida,
                SUM(dv.subtotal) AS importe
            FROM DetalleVenta dv
            INNER JOIN Ventas v
                ON v.id_venta = dv.id_venta
            INNER JOIN Productos p
                ON p.id_producto = dv.id_producto
            ${fVentas.sql}
            GROUP BY p.codigo, p.nombre
            ORDER BY cantidad_vendida DESC, importe DESC
        `, fVentas.parametros),

        ejecutarConsulta(`
            SELECT TOP 20
                codigo,
                nombre,
                stock,
                stock_minimo,
                precio
            FROM Productos
            WHERE estado = 1
              AND stock <= stock_minimo
            ORDER BY stock ASC, nombre ASC
        `),

        ejecutarConsulta(`
            SELECT
                s.estado,
                COUNT(*) AS cantidad
            FROM Servicios s
            ${fServicios.sql}
            GROUP BY s.estado
            ORDER BY s.estado
        `, fServicios.parametros),

        ejecutarConsulta(`
            SELECT TOP 50
                v.id_venta,
                v.fecha,
                cl.nombres_razon_social AS cliente,
                v.total,
                v.estado,
                v.metodo_pago
            FROM Ventas v
            INNER JOIN Clientes cl
                ON cl.id_cliente = v.id_cliente
            ${fVentas.sql}
            ORDER BY v.id_venta DESC
        `, fVentas.parametros),

        ejecutarConsulta(`
            SELECT TOP 50
                c.id_compra,
                c.fecha,
                p.razon_social AS proveedor,
                c.total,
                c.estado,
                c.metodo_pago
            FROM Compras c
            INNER JOIN Proveedores p
                ON p.id_proveedor = c.id_proveedor
            ${fCompras.sql}
            ORDER BY c.id_compra DESC
        `, fCompras.parametros)
    ]);

    const ventas = ventasResumen[0] || {};
    const compras = comprasResumen[0] || {};
    const caja = cajaResumen[0] || {};
    const inventario = inventarioResumen[0] || {};

    return {
        periodo: {
            desde: desde || null,
            hasta: hasta || null
        },
        kpis: {
            ventas_cantidad: Number(ventas.cantidad || 0),
            ventas_total: Number(ventas.total || 0),
            compras_cantidad: Number(compras.cantidad || 0),
            compras_total: Number(compras.total || 0),
            ingresos_caja: Number(caja.ingresos || 0),
            egresos_caja: Number(caja.egresos || 0),
            balance_caja: Number(caja.ingresos || 0) - Number(caja.egresos || 0),
            productos: Number(inventario.productos || 0),
            unidades_stock: Number(inventario.unidades_stock || 0),
            productos_stock_bajo: Number(inventario.productos_stock_bajo || 0)
        },
        top_productos: topProductos,
        stock_bajo: stockBajo,
        servicios_estados: serviciosEstados,
        ventas_recientes: ventasRecientes,
        compras_recientes: comprasRecientes
    };
}

async function obtenerResumen(req, res) {
    try {
        const desde = String(req.query.desde || '').trim();
        const hasta = String(req.query.hasta || '').trim();
        const errorPeriodo = validarPeriodo(desde, hasta);

        if (errorPeriodo) {
            return res.status(400).json({
                success: false,
                mensaje: errorPeriodo
            });
        }

        const datos = await obtenerDatosReporte(desde, hasta);

        return res.status(200).json({
            success: true,
            ...datos
        });

    } catch (error) {
        console.error('Error al generar reportes:', error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error interno al generar los reportes'
        });
    }
}

function xmlEscape(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function celdaExcel(valor, tipo = 'String', style = '') {
    const styleAttr = style ? ` ss:StyleID="${style}"` : '';
    return `<Cell${styleAttr}><Data ss:Type="${tipo}">${xmlEscape(valor)}</Data></Cell>`;
}

function filaExcel(celdas) {
    return `<Row>${celdas.join('')}</Row>`;
}

function hojaExcel(nombre, filas) {
    return `
        <Worksheet ss:Name="${xmlEscape(nombre)}">
            <Table>
                ${filas.join('\n')}
            </Table>
        </Worksheet>`;
}

function fechaTextoExcel(valor) {
    if (!valor) return '';
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return String(valor);
    return d.toLocaleString('es-PE');
}

function construirExcelXml(datos) {
    const periodo = datos.periodo.desde || datos.periodo.hasta
        ? `${datos.periodo.desde || 'Inicio'} a ${datos.periodo.hasta || 'Hoy'}`
        : 'Todos los registros';

    const resumen = [
        filaExcel([celdaExcel('DMV SUMINISTROS E INGENIERÍA', 'String', 'Titulo')]),
        filaExcel([celdaExcel('Reporte gerencial APF3', 'String', 'Subtitulo')]),
        filaExcel([celdaExcel('Periodo', 'String', 'Cabecera'), celdaExcel(periodo)]),
        filaExcel([celdaExcel('Indicador', 'String', 'Cabecera'), celdaExcel('Valor', 'String', 'Cabecera')]),
        filaExcel([celdaExcel('Cantidad de ventas'), celdaExcel(datos.kpis.ventas_cantidad, 'Number')]),
        filaExcel([celdaExcel('Total ventas'), celdaExcel(datos.kpis.ventas_total, 'Number', 'Moneda')]),
        filaExcel([celdaExcel('Cantidad de compras'), celdaExcel(datos.kpis.compras_cantidad, 'Number')]),
        filaExcel([celdaExcel('Total compras'), celdaExcel(datos.kpis.compras_total, 'Number', 'Moneda')]),
        filaExcel([celdaExcel('Ingresos de caja'), celdaExcel(datos.kpis.ingresos_caja, 'Number', 'Moneda')]),
        filaExcel([celdaExcel('Egresos de caja'), celdaExcel(datos.kpis.egresos_caja, 'Number', 'Moneda')]),
        filaExcel([celdaExcel('Balance de caja'), celdaExcel(datos.kpis.balance_caja, 'Number', 'Moneda')]),
        filaExcel([celdaExcel('Productos activos'), celdaExcel(datos.kpis.productos, 'Number')]),
        filaExcel([celdaExcel('Unidades en stock'), celdaExcel(datos.kpis.unidades_stock, 'Number')]),
        filaExcel([celdaExcel('Productos con stock bajo'), celdaExcel(datos.kpis.productos_stock_bajo, 'Number')])
    ];

    const top = [
        filaExcel([
            celdaExcel('Código', 'String', 'Cabecera'),
            celdaExcel('Producto', 'String', 'Cabecera'),
            celdaExcel('Cantidad vendida', 'String', 'Cabecera'),
            celdaExcel('Importe', 'String', 'Cabecera')
        ]),
        ...datos.top_productos.map(x => filaExcel([
            celdaExcel(x.codigo),
            celdaExcel(x.nombre),
            celdaExcel(Number(x.cantidad_vendida || 0), 'Number'),
            celdaExcel(Number(x.importe || 0), 'Number', 'Moneda')
        ]))
    ];

    const stock = [
        filaExcel([
            celdaExcel('Código', 'String', 'Cabecera'),
            celdaExcel('Producto', 'String', 'Cabecera'),
            celdaExcel('Stock', 'String', 'Cabecera'),
            celdaExcel('Stock mínimo', 'String', 'Cabecera'),
            celdaExcel('Precio', 'String', 'Cabecera')
        ]),
        ...datos.stock_bajo.map(x => filaExcel([
            celdaExcel(x.codigo),
            celdaExcel(x.nombre),
            celdaExcel(Number(x.stock || 0), 'Number'),
            celdaExcel(Number(x.stock_minimo || 0), 'Number'),
            celdaExcel(Number(x.precio || 0), 'Number', 'Moneda')
        ]))
    ];

    const servicios = [
        filaExcel([
            celdaExcel('Estado', 'String', 'Cabecera'),
            celdaExcel('Cantidad', 'String', 'Cabecera')
        ]),
        ...datos.servicios_estados.map(x => filaExcel([
            celdaExcel(x.estado),
            celdaExcel(Number(x.cantidad || 0), 'Number')
        ]))
    ];

    const ventas = [
        filaExcel([
            celdaExcel('ID', 'String', 'Cabecera'),
            celdaExcel('Fecha', 'String', 'Cabecera'),
            celdaExcel('Cliente', 'String', 'Cabecera'),
            celdaExcel('Método de pago', 'String', 'Cabecera'),
            celdaExcel('Total', 'String', 'Cabecera'),
            celdaExcel('Estado', 'String', 'Cabecera')
        ]),
        ...datos.ventas_recientes.map(x => filaExcel([
            celdaExcel(Number(x.id_venta || 0), 'Number'),
            celdaExcel(fechaTextoExcel(x.fecha)),
            celdaExcel(x.cliente),
            celdaExcel(x.metodo_pago || '-'),
            celdaExcel(Number(x.total || 0), 'Number', 'Moneda'),
            celdaExcel(x.estado)
        ]))
    ];

    const compras = [
        filaExcel([
            celdaExcel('ID', 'String', 'Cabecera'),
            celdaExcel('Fecha', 'String', 'Cabecera'),
            celdaExcel('Proveedor', 'String', 'Cabecera'),
            celdaExcel('Método de pago', 'String', 'Cabecera'),
            celdaExcel('Total', 'String', 'Cabecera'),
            celdaExcel('Estado', 'String', 'Cabecera')
        ]),
        ...datos.compras_recientes.map(x => filaExcel([
            celdaExcel(Number(x.id_compra || 0), 'Number'),
            celdaExcel(fechaTextoExcel(x.fecha)),
            celdaExcel(x.proveedor),
            celdaExcel(x.metodo_pago || '-'),
            celdaExcel(Number(x.total || 0), 'Number', 'Moneda'),
            celdaExcel(x.estado)
        ]))
    ];

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
    <Styles>
        <Style ss:ID="Default" ss:Name="Normal">
            <Alignment ss:Vertical="Bottom"/>
            <Borders/>
            <Font ss:FontName="Calibri" ss:Size="11"/>
            <Interior/>
            <NumberFormat/>
            <Protection/>
        </Style>
        <Style ss:ID="Titulo">
            <Font ss:FontName="Calibri" ss:Size="16" ss:Bold="1"/>
        </Style>
        <Style ss:ID="Subtitulo">
            <Font ss:FontName="Calibri" ss:Size="12" ss:Bold="1"/>
        </Style>
        <Style ss:ID="Cabecera">
            <Font ss:FontName="Calibri" ss:Bold="1"/>
            <Interior ss:Color="#D9EAF7" ss:Pattern="Solid"/>
        </Style>
        <Style ss:ID="Moneda">
            <NumberFormat ss:Format="S/ #,##0.00"/>
        </Style>
    </Styles>
    ${hojaExcel('Resumen', resumen)}
    ${hojaExcel('Top Productos', top)}
    ${hojaExcel('Stock Bajo', stock)}
    ${hojaExcel('Servicios', servicios)}
    ${hojaExcel('Ventas', ventas)}
    ${hojaExcel('Compras', compras)}
</Workbook>`;
}

function limpiarPdfTexto(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
}

function cortarLinea(texto, max = 95) {
    const limpio = String(texto ?? '').replace(/\s+/g, ' ').trim();
    if (!limpio) return [''];

    const palabras = limpio.split(' ');
    const lineas = [];
    let actual = '';

    for (const palabra of palabras) {
        const candidato = actual ? `${actual} ${palabra}` : palabra;
        if (candidato.length > max && actual) {
            lineas.push(actual);
            actual = palabra;
        } else {
            actual = candidato;
        }
    }

    if (actual) lineas.push(actual);
    return lineas;
}

function crearPdfDesdeLineas(lineas) {
    const porPagina = 45;
    const paginas = [];

    for (let i = 0; i < lineas.length; i += porPagina) {
        paginas.push(lineas.slice(i, i + porPagina));
    }

    if (!paginas.length) paginas.push(['Sin información']);

    const objetos = [];
    objetos.push('<< /Type /Catalog /Pages 2 0 R >>');

    const pageObjectIds = [];
    const contentObjectIds = [];
    let nextId = 4;

    paginas.forEach(() => {
        pageObjectIds.push(nextId++);
        contentObjectIds.push(nextId++);
    });

    objetos.push(`<< /Type /Pages /Kids [${pageObjectIds.map(id => `${id} 0 R`).join(' ')}] /Count ${paginas.length} >>`);
    objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

    paginas.forEach((pagina, index) => {
        const contenido = [];
        contenido.push('BT');
        contenido.push('/F1 10 Tf');
        contenido.push('40 800 Td');
        contenido.push('12 TL');

        pagina.forEach((linea, lineaIndex) => {
            const text = limpiarPdfTexto(linea);
            if (lineaIndex === 0) {
                contenido.push(`(${text}) Tj`);
            } else {
                contenido.push(`T* (${text}) Tj`);
            }
        });

        contenido.push('ET');
        const stream = contenido.join('\n');

        const pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectIds[index]} 0 R >>`;
        const contentObj = `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`;

        objetos.push(pageObj);
        objetos.push(contentObj);
    });

    let pdf = '%PDF-1.4\n';
    const offsets = [0];

    objetos.forEach((objeto, index) => {
        offsets[index + 1] = Buffer.byteLength(pdf, 'ascii');
        pdf += `${index + 1} 0 obj\n${objeto}\nendobj\n`;
    });

    const xrefOffset = Buffer.byteLength(pdf, 'ascii');
    pdf += `xref\n0 ${objetos.length + 1}\n`;
    pdf += '0000000000 65535 f \n';

    for (let i = 1; i <= objetos.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return Buffer.from(pdf, 'ascii');
}

function monedaPdf(valor) {
    return `S/ ${Number(valor || 0).toFixed(2)}`;
}

function construirLineasPdf(datos) {
    const periodo = datos.periodo.desde || datos.periodo.hasta
        ? `${datos.periodo.desde || 'Inicio'} a ${datos.periodo.hasta || 'Hoy'}`
        : 'Todos los registros';

    const lineas = [
        'DMV SUMINISTROS E INGENIERIA',
        'REPORTE GERENCIAL - APF3',
        `Periodo: ${periodo}`,
        `Generado: ${new Date().toLocaleString('es-PE')}`,
        '',
        'RESUMEN EJECUTIVO',
        `Ventas: ${datos.kpis.ventas_cantidad} operacion(es) | ${monedaPdf(datos.kpis.ventas_total)}`,
        `Compras: ${datos.kpis.compras_cantidad} operacion(es) | ${monedaPdf(datos.kpis.compras_total)}`,
        `Caja: ingresos ${monedaPdf(datos.kpis.ingresos_caja)} | egresos ${monedaPdf(datos.kpis.egresos_caja)} | balance ${monedaPdf(datos.kpis.balance_caja)}`,
        `Inventario: ${datos.kpis.productos} producto(s), ${datos.kpis.unidades_stock} unidad(es), ${datos.kpis.productos_stock_bajo} con stock bajo`,
        '',
        'PRODUCTOS MAS VENDIDOS'
    ];

    if (datos.top_productos.length) {
        datos.top_productos.forEach((x, i) => {
            lineas.push(`${i + 1}. ${x.codigo} - ${x.nombre} | Cantidad: ${Number(x.cantidad_vendida || 0)} | Importe: ${monedaPdf(x.importe)}`);
        });
    } else {
        lineas.push('Sin datos para el periodo.');
    }

    lineas.push('', 'PRODUCTOS CON STOCK BAJO');
    if (datos.stock_bajo.length) {
        datos.stock_bajo.forEach(x => {
            lineas.push(`${x.codigo} - ${x.nombre} | Stock: ${Number(x.stock || 0)} | Minimo: ${Number(x.stock_minimo || 0)} | Precio: ${monedaPdf(x.precio)}`);
        });
    } else {
        lineas.push('No hay productos con stock bajo.');
    }

    lineas.push('', 'SERVICIOS POR ESTADO');
    if (datos.servicios_estados.length) {
        datos.servicios_estados.forEach(x => {
            lineas.push(`${x.estado}: ${Number(x.cantidad || 0)}`);
        });
    } else {
        lineas.push('Sin datos para el periodo.');
    }

    lineas.push('', 'VENTAS RECIENTES');
    datos.ventas_recientes.slice(0, 20).forEach(x => {
        lineas.push(`#${x.id_venta} | ${fechaTextoExcel(x.fecha)} | ${x.cliente} | ${x.metodo_pago || '-'} | ${monedaPdf(x.total)} | ${x.estado}`);
    });
    if (!datos.ventas_recientes.length) lineas.push('Sin ventas.');

    lineas.push('', 'COMPRAS RECIENTES');
    datos.compras_recientes.slice(0, 20).forEach(x => {
        lineas.push(`#${x.id_compra} | ${fechaTextoExcel(x.fecha)} | ${x.proveedor} | ${x.metodo_pago || '-'} | ${monedaPdf(x.total)} | ${x.estado}`);
    });
    if (!datos.compras_recientes.length) lineas.push('Sin compras.');

    return lineas.flatMap(linea => cortarLinea(linea));
}

async function exportarExcel(req, res) {
    try {
        const desde = String(req.query.desde || '').trim();
        const hasta = String(req.query.hasta || '').trim();
        const errorPeriodo = validarPeriodo(desde, hasta);

        if (errorPeriodo) {
            return res.status(400).json({
                success: false,
                mensaje: errorPeriodo
            });
        }

        const datos = await obtenerDatosReporte(desde, hasta);
        const contenido = construirExcelXml(datos);
        const fechaArchivo = new Date().toISOString().slice(0, 10);

        res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="DMV_Reporte_${fechaArchivo}.xls"`);
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(Buffer.from(contenido, 'utf8'));

    } catch (error) {
        console.error('Error al exportar Excel:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error interno al exportar el reporte a Excel'
        });
    }
}

async function exportarPdf(req, res) {
    try {
        const desde = String(req.query.desde || '').trim();
        const hasta = String(req.query.hasta || '').trim();
        const errorPeriodo = validarPeriodo(desde, hasta);

        if (errorPeriodo) {
            return res.status(400).json({
                success: false,
                mensaje: errorPeriodo
            });
        }

        const datos = await obtenerDatosReporte(desde, hasta);
        const pdf = crearPdfDesdeLineas(construirLineasPdf(datos));
        const fechaArchivo = new Date().toISOString().slice(0, 10);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="DMV_Reporte_${fechaArchivo}.pdf"`);
        res.setHeader('Content-Length', pdf.length);
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(pdf);

    } catch (error) {
        console.error('Error al exportar PDF:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error interno al exportar el reporte a PDF'
        });
    }
}

module.exports = {
    obtenerResumen,
    exportarExcel,
    exportarPdf
};
