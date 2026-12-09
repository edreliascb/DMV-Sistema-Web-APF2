const { test } = require('node:test');
const assert = require('node:assert/strict');
const { esOperacionTributariaBloqueada, bloquearEnviosTributarios } = require('../middleware/bloquear-envios-tributarios.middleware');

test('bloquea crear y enviar facturas/boletas', () => {
 for (const url of ['/api/comprobantes/emitir', '/api/comprobantes/7/enviar', '/api/resumenes-sunat/generar', '/api/resumenes-sunat/4/enviar', '/api/resumenes-sunat/4/consultar', '/api/gre-sunat/5/enviar']) {
  assert.equal(esOperacionTributariaBloqueada('POST',url),true,url);
 }
});
test('bloquea consultar servicios GRE con credenciales', () => {
 assert.equal(esOperacionTributariaBloqueada('GET','/api/gre-sunat/5/consultar'),true);
});
test('mantiene consultas DNI/RUC y registro comercial', () => {
 for(const url of ['/api/datos-peru/dni/12345678','/api/datos-peru/ruc/20123456789','/api/clientes','/api/ventas']) {
  assert.equal(esOperacionTributariaBloqueada('GET',url),false,url);
 }
 assert.equal(esOperacionTributariaBloqueada('POST','/api/ventas'),false);
 assert.equal(esOperacionTributariaBloqueada('GET','/api/comprobantes/5'),false);
});
test('responde 403 sin llamar al siguiente controlador en endpoints de emision', () => {
 let status, body, nextCalled=false;
 const req={method:'POST',originalUrl:'/api/comprobantes/123/enviar?test=1'};
 const res={status(c){status=c;return this;},json(data){body=data;return this;}};
 bloquearEnviosTributarios(req,res,()=>{nextCalled=true;});
 assert.equal(status,403);assert.equal(body.codigo,'EMISION_TRIBUTARIA_DESACTIVADA');assert.equal(nextCalled,false);
});
