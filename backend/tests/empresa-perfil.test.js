const test=require('node:test');const assert=require('node:assert/strict');const p=require('../services/empresa-perfil.service');
const datos={ruc:'20604082570',razon_social:'DMV',nombre_comercial:'',direccion:'Calle de prueba',ubigeo:'150117',departamento:'Lima',provincia:'Lima',distrito:'Los Olivos',serie_factura:'F001',serie_boleta:'B001'};
test('perfil válido',()=>assert.deepEqual(p.validarFiscal(datos,{}),datos));
test('ruc distinto al configurado',()=>assert.throws(()=>p.validarFiscal(datos,{SUNAT_RUC:'20100000000'})));
test('ruc dígito incorrecto',()=>assert.throws(()=>p.validarFiscal({...datos,ruc:'20604082571'},{})));
test('ubigeo inválido',()=>assert.throws(()=>p.validarFiscal({...datos,ubigeo:'123'},{})));
test('no cambiar serie configurada',()=>assert.throws(()=>p.validarFiscal(datos,{SUNAT_SERIE_FACTURA:'F002'})));
test('distrito requerido',()=>assert.throws(()=>p.validarFiscal({...datos,distrito:''},{})));
test('número peruano',()=>assert.equal(p.normalizarNumero('+51 987 654 321'),'51987654321'));
test('número inválido',()=>assert.throws(()=>p.normalizarNumero('+51 123')));
test('rechazar caracteres de control',()=>assert.throws(()=>p.validarFiscal({...datos,direccion:'a\nb'},{})));
test('contextos aislados',async()=>{await Promise.all(['A','B'].map(razon_social=>p.contexto.run({fiscal:{razon_social}},async()=>{await new Promise(r=>setImmediate(r));assert.equal(p.fiscal().razon_social,razon_social);})));});
test('Meta: verificación sin envío y bloqueo de remitente incorrecto',async()=>{
 const wa=require('../services/whatsapp.service');const old=global.fetch;const env={};for(const k of ['WHATSAPP_PHONE_NUMBER_ID','WHATSAPP_ACCESS_TOKEN','WHATSAPP_GRAPH_VERSION'])env[k]=process.env[k];
 try{process.env.WHATSAPP_PHONE_NUMBER_ID='12345';process.env.WHATSAPP_ACCESS_TOKEN='mock';process.env.WHATSAPP_GRAPH_VERSION='v26.0';let calls=0;global.fetch=async(url,opts)=>{calls++;assert.equal(opts.method,undefined);assert.match(url,/fields=display_phone_number/);return {ok:true,json:async()=>({display_phone_number:'+51 987 654 321'})};};assert.equal((await wa.verificarNumeroMeta('51987654321')).coincide,true);await p.contexto.run({whatsapp:{numero:'51999999999'}},async()=>{await assert.rejects(()=>wa.enviarTexto({telefono:'51911111111',mensaje:'prueba'}),/no coincide/);});assert.equal(calls,2);}finally{global.fetch=old;for(const [k,v] of Object.entries(env)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
