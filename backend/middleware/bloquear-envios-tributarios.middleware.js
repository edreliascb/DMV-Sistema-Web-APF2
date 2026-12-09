/*
 * DMV - Bloqueo preventivo de emisiones tributarias.
 * Este proyecto NO esta autorizado para emitir ni transmitir CPE/GRE.
 * No elimina ventas, clientes, datos ni registros existentes.
 * Activado por defecto, sin interruptor en variables de entorno.
 */
'use strict';

const reglas = [
  // Comprobantes: no generar folios fiscales ni enviar documentos.
  ['POST', /^\/api\/comprobantes\/emitir$/i],
  ['POST', /^\/api\/comprobantes\/\d+\/enviar$/i],
  // Boletas: no generar ni transmitir resumenes tributarios.
  ['POST', /^\/api\/resumenes-sunat\/generar$/i],
  ['POST', /^\/api\/resumenes-sunat\/\d+\/(enviar|consultar)$/i],
  // GRE: deshabilitadas tambien por no contar con autorizacion tributaria.
  ['POST', /^\/api\/gre-sunat\/(desde-venta|desde-transferencia)\/\d+$/i],
  ['POST', /^\/api\/gre-sunat\/\d+\/enviar$/i],
  ['GET',  /^\/api\/gre-sunat\/\d+\/consultar$/i]
];

function esOperacionTributariaBloqueada(metodo, ruta) {
  const m = String(metodo || '').toUpperCase();
  const path = String(ruta || '').split('?')[0].replace(/\/+$/, '');
  return reglas.some(([method, patron]) => method === m && patron.test(path));
}

function bloquearEnviosTributarios(req, res, next) {
  const ruta = req.originalUrl || req.url || '';
  if (!esOperacionTributariaBloqueada(req.method, ruta)) return next();
  return res.status(403).json({
    success: false,
    codigo: 'EMISION_TRIBUTARIA_DESACTIVADA',
    mensaje: 'La emision y el envio de comprobantes electronicos a SUNAT estan desactivados. El sistema solo gestiona operaciones internas; no genera comprobantes con validez tributaria.'
  });
}

module.exports = { bloquearEnviosTributarios, esOperacionTributariaBloqueada };
