'use strict';const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const {centavos,prepararPago,control,trazabilidad}=require('../services/dmv-orquestacion.service');
const body={monto:25.5,saldo_esperado:100,metodo_pago:'EFECTIVO'};const plan=(tipo='VENTA',b=body)=>prepararPago(tipo,1,2,b,'EFECTIVO');
test('centavos exactos',()=>{a.equal(centavos('0.01'),1);a.equal(centavos('100.99'),10099);a.equal(centavos(1.001),null);a.equal(centavos(null),null);});
test('requiere saldo esperado',()=>a.equal(plan('VENTA',{monto:10,metodo_pago:'EFECTIVO'}),null));
test('rechaza sobrepago y cero',()=>{a.equal(plan('VENTA',{...body,monto:100.01}),null);a.equal(plan('COMPRA',{...body,monto:0}),null);});
test('rechaza tipo e identidad inválidos',()=>{a.equal(plan('otra'),null);a.equal(prepararPago('VENTA',-1,1,body,'EFECTIVO'),null);a.equal(prepararPago('VENTA',1,1,body,'CREDITO'),null);});
test('cobro: bloqueo y validación preceden escrituras',()=>{const {sql,params}=plan();a.match(sql,/Ventas WITH\(UPDLOCK,HOLDLOCK\)/);a.ok(sql.indexOf('@saldo<>@esperado')<sql.indexOf('INSERT INTO PagosVentas'));a.match(sql,/'INGRESO'/);a.equal(params.length,6);a.equal((sql.match(/\?/g)||[]).length,params.length);});
test('pago: caja bloqueada y disponibilidad validada',()=>{const {sql}=plan('COMPRA');a.match(sql,/Compras WITH\(UPDLOCK,HOLDLOCK\)/);a.match(sql,/Caja WITH\(UPDLOCK,HOLDLOCK\)/);a.ok(sql.indexOf('@disponible<@monto')<sql.indexOf('INSERT INTO PagosProveedores'));a.match(sql,/ROLLBACK TRANSACTION/);a.match(sql,/COMMIT TRANSACTION/);});
test('conserva la regla de estado parcial',()=>a.match(plan().sql,/@nuevoPagado>0 THEN 'PARCIAL'/));
const fila={estado:'COMPLETADA',total:100,total_pagado:25,saldo_pendiente:75,unidades:2,kardex:2,caja:25};
test('totales coherentes',()=>a.equal(control(fila,'VENTA'),'Totales coinciden'));
test('detecta divergencias',()=>a.equal(control({...fila,saldo_pendiente:50,kardex:4,caja:50},'VENTA'),'Revisar: Saldos, Kardex, Caja'));
test('no oculta saldo ausente',()=>a.match(control({...fila,total_pagado:null},'VENTA'),/Saldos/));
test('reporte solo lee y distingue recepción',async()=>{const q=[];const r=await trazabilidad(async sql=>{q.push(sql);return [];});a.equal(q.length,2);a.ok(q.every(x=>/^SELECT/.test(x)&&!/\b(INSERT|DELETE|UPDATE|ALTER)\b/i.test(x)));a.match(q[1],/ENTRADA_RECEPCION/);a.deepEqual(r.ventas,[]);});
test('errores SQL no se convierten en cero',async()=>a.rejects(trazabilidad(async()=>{throw Error('SQL');}),/SQL/));
const source=n=>fs.readFileSync(path.join(__dirname,'../controllers',n+'.controller.js'),'utf8');
test('ventas conservan transacción y locks de productos',()=>{const s=source('ventas');a.match(s,/DetalleCotizacion dc WITH \(HOLDLOCK\)/);a.match(s,/Productos p WITH \(UPDLOCK, HOLDLOCK\)/);a.match(s,/Detalle duplicado/);});
test('recepción comprueba saldo y versión antes de insertar compra',()=>{const s=source('abastecimiento');a.match(s,/cantidad_recibida=\? AND cantidad_recibida\+\?<=cantidad_solicitada/);a.match(s,/RecepcionesCompra WITH\(UPDLOCK,HOLDLOCK\)/);a.match(s,/IF @saldoGuard<@montoGuard/);});
test('cotización vendida no se reabre por carrera',()=>a.match(source('cotizaciones'),/AND estado = \? AND estado <> 'VENDIDA'/));
const vm=require('node:vm');
function cargarControlador(nombre,consulta){const mod={exports:{}};vm.runInNewContext(source(nombre),{module:mod,require:n=>{
 if(n.includes('/config/db'))return {ejecutarConsulta:consulta};
 if(n.includes('dmv-orquestacion'))return {prepararPago};
 if(n.includes('pagos.service'))return {normalizarMetodoPago:x=>x,requiereCaja:x=>x!=='CREDITO'};
 return new Proxy({}, {get:()=>async()=>{}});
},console:{error:()=>{}}});return mod.exports;}
function respuesta(){return {codigo:200,body:null,status(x){this.codigo=x;return this;},json(x){this.body=x;return this;}};}
const reqPago={params:{id:'1'},usuario:{id_usuario:2},body};
test('controlador pago realiza una única llamada de escritura',async()=>{let llamadas=0;const c=cargarControlador('finanzas',async(sql,params)=>{llamadas++;a.match(sql,/BEGIN TRANSACTION/);a.equal(params[3],100);return [{id_pago:1}];});const r=respuesta();await c.registrarPagoVenta(reqPago,r);a.equal(llamadas,1);a.equal(r.codigo,201);});
test('conflicto de saldo retorna 409, no vuelve a escribir',async()=>{let llamadas=0;const c=cargarControlador('finanzas',async()=>{llamadas++;throw Object.assign(Error('conflicto'),{number:53102});});const r=respuesta();await c.registrarPagoProveedor(reqPago,r);a.equal(llamadas,1);a.equal(r.codigo,409);});
for(const metodo of ['EFECTIVO','CREDITO'])test('conversión recepción '+metodo+' usa parámetros completos y no repite stock',async()=>{const c=cargarControlador('abastecimiento',async(sql,p)=>{if(sql.includes('BEGIN TRANSACTION')){a.equal((sql.match(/\?/g)||[]).length,p.length);a.doesNotMatch(sql,/UPDATE Productos|INSERT INTO Kardex/);return [{id_compra:1}];}if(sql.includes('r.id_recepcion,r.id_orden'))return [{id_recepcion:2,id_orden:3,id_proveedor:4}];if(sql.includes('rd.id_producto'))return [{id_producto:4,cantidad_recibida:2,costo_unitario:10}];if(sql.includes('TOP 1 id_caja'))return [{id_caja:1,saldo_inicial:100}];if(sql.includes(' neto '))return [{neto:0}];throw Error('consulta inesperada');});const r=respuesta();await c.convertirRecepcionACompra({params:{id:2},usuario:{id_usuario:1},body:{metodo_pago:metodo}},r);a.equal(r.codigo,201);});
test('recepción comprueba parámetros de las líneas y la versión leída',async()=>{const c=cargarControlador('abastecimiento',async(sql,p)=>{if(sql.includes('BEGIN TRANSACTION')){a.equal((sql.match(/\?/g)||[]).length,p.length);a.equal(p[0],1);a.match(sql,/cantidad_recibida=\?/);return [{id_recepcion:1}];}if(sql.includes('SELECT id_orden,estado'))return [{id_orden:1,estado:'PARCIAL'}];if(sql.includes('SELECT id_detalle,id_producto'))return [{id_detalle:5,id_producto:3,cantidad_solicitada:4,cantidad_recibida:1}];throw Error('consulta inesperada');});const r=respuesta();await c.registrarRecepcion({params:{id:1},usuario:{id_usuario:1},body:{productos:[{id_detalle:5,cantidad_recibida:2}]}},r);a.equal(r.codigo,201);});
