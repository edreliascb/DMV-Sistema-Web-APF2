const { fiscal: perfilFiscal } = require('./empresa-perfil.service');
function limpiarPdf(valor) {
    return String(valor ?? '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7E]/g, '?')
        .replaceAll('\\', '\\\\')
        .replaceAll('(', '\\(')
        .replaceAll(')', '\\)');
}

function moneda(valor) {
    const n = Number(valor || 0);
    return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

function fechaCorta(valor) {
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toISOString().slice(0, 10);
}

function construirPdfLineas(lineas = []) {
    const comandos = ['BT', '/F1 10 Tf'];
    let y = 805;
    for (const linea of lineas) {
        if (y < 48) break;
        comandos.push(`1 0 0 1 42 ${y} Tm (${limpiarPdf(linea)}) Tj`);
        y -= 15;
    }
    comandos.push('ET');
    const stream = comandos.join('\n');
    const objetos = [];
    objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objetos[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objetos[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objetos[5] = `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 1; i <= 5; i++) {
        offsets[i] = Buffer.byteLength(pdf, 'ascii');
        pdf += `${i} 0 obj\n${objetos[i]}\nendobj\n`;
    }
    const xref = Buffer.byteLength(pdf, 'ascii');
    pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for (let i = 1; i <= 5; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(pdf, 'ascii');
}

function construirPdfCotizacion({ cotizacion, detalles }) {
    const empresa = perfilFiscal().razon_social || 'DMV SUMINISTROS E INGENIERIA';
    const ruc = perfilFiscal().ruc;
    const direccion = perfilFiscal().direccion;
    const lineas = [
        empresa,
        ruc ? `RUC: ${ruc}` : '',
        direccion,
        '',
        `COTIZACION N. ${String(cotizacion.id_cotizacion).padStart(6, '0')}`,
        `Fecha de emision: ${fechaCorta(cotizacion.fecha)}`,
        `Valida hasta: ${fechaCorta(cotizacion.fecha_vencimiento)}`,
        `Vigencia: ${Number(cotizacion.validez_dias || 15)} dia(s)`,
        `Estado: ${cotizacion.estado || '-'}`,
        '',
        `Cliente: ${cotizacion.cliente}`,
        `${cotizacion.tipo_documento || 'DOC'}: ${cotizacion.numero_documento || '-'}`,
        `Telefono: ${cotizacion.telefono || '-'}`,
        `Direccion: ${cotizacion.direccion || '-'}`,
        '',
        'DETALLE'
    ].filter(Boolean);

    detalles.forEach((item, i) => {
        lineas.push(
            `${i + 1}. ${item.cantidad} x ${item.producto} | P.U. S/ ${moneda(item.precio_unitario)} | S/ ${moneda(item.subtotal)}`
        );
    });

    lineas.push(
        '',
        `Subtotal: S/ ${moneda(cotizacion.subtotal)}`,
        `IGV 18%: S/ ${moneda(cotizacion.igv)}`,
        `TOTAL: S/ ${moneda(cotizacion.total)}`,
        '',
        cotizacion.observaciones ? `Observaciones: ${cotizacion.observaciones}` : '',
        cotizacion.condiciones_comerciales ? `Condiciones comerciales: ${cotizacion.condiciones_comerciales}` : '',
        '',
        'Precios expresados en soles e incluyen IGV cuando corresponda.',
        'Documento generado por el sistema web de DMV Suministros e Ingenieria.'
    );

    return construirPdfLineas(lineas);
}

module.exports = {
    construirPdfCotizacion,
    construirPdfLineas
};
