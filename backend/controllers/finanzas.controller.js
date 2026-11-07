const { ejecutarConsulta } = require('../config/db');
const { asegurarEsquemaFinanzas } = require('../services/finanzas.service');
const { METODOS_PAGO, normalizarMetodoPago } = require('../services/pagos.service');

const dinero = v => Number(Number(v || 0).toFixed(2));

async function actualizarEstados() {
  await ejecutarConsulta(`
    UPDATE Ventas SET estado_pago = CASE
      WHEN saldo_pendiente <= 0 THEN 'PAGADO'
      WHEN total_pagado > 0 THEN 'PARCIAL'
      WHEN fecha_vencimiento IS NOT NULL AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 'VENCIDO'
      ELSE 'PENDIENTE' END
    WHERE saldo_pendiente IS NOT NULL;
    UPDATE Compras SET estado_pago = CASE
      WHEN saldo_pendiente <= 0 THEN 'PAGADO'
      WHEN total_pagado > 0 THEN 'PARCIAL'
      WHEN fecha_vencimiento IS NOT NULL AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 'VENCIDO'
      ELSE 'PENDIENTE' END
    WHERE saldo_pendiente IS NOT NULL;
  `);
}

async function resumenFinanciero(req,res){
  try {
    await asegurarEsquemaFinanzas(); await actualizarEstados();
    const [cobrar,pagar,caja] = await Promise.all([
      ejecutarConsulta(`SELECT ISNULL(SUM(saldo_pendiente),0) total, COUNT(*) cantidad, ISNULL(SUM(CASE WHEN estado_pago='VENCIDO' THEN saldo_pendiente ELSE 0 END),0) vencido FROM Ventas WHERE saldo_pendiente>0`),
      ejecutarConsulta(`SELECT ISNULL(SUM(saldo_pendiente),0) total, COUNT(*) cantidad, ISNULL(SUM(CASE WHEN estado_pago='VENCIDO' THEN saldo_pendiente ELSE 0 END),0) vencido FROM Compras WHERE saldo_pendiente>0`),
      ejecutarConsulta(`SELECT TOP 1 id_caja,saldo_inicial,estado FROM Caja WHERE estado='ABIERTA' ORDER BY id_caja DESC`)
    ]);
    let saldoCaja=0;
    if(caja.length){
      const m=await ejecutarConsulta(`SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE -monto END),0) neto FROM MovimientosCaja WHERE id_caja=?`,[caja[0].id_caja]);
      saldoCaja=dinero(Number(caja[0].saldo_inicial)+Number(m[0].neto||0));
    }
    res.json({success:true,resumen:{cuentas_cobrar:{...cobrar[0]},cuentas_pagar:{...pagar[0]},caja:{abierta:caja.length>0,id_caja:caja[0]?.id_caja||null,saldo_actual:saldoCaja}}});
  } catch(e){ res.status(500).json({success:false,mensaje:'Error al generar resumen financiero'}); }
}

async function listarCuentasCobrar(req,res){
  try{
    await asegurarEsquemaFinanzas(); await actualizarEstados();
    const estado=String(req.query.estado||'').trim().toUpperCase();
    const filtro=estado?` AND v.estado_pago = ?`:'';
    const params=estado?[estado]:[];
    const rows=await ejecutarConsulta(`
      SELECT v.id_venta,v.fecha,v.total,v.total_pagado,v.saldo_pendiente,v.fecha_vencimiento,v.estado_pago,v.metodo_pago,
             c.numero_documento,c.nombres_razon_social cliente,c.telefono,
             DATEDIFF(DAY, CAST(GETDATE() AS DATE), v.fecha_vencimiento) dias_para_vencer
      FROM Ventas v INNER JOIN Clientes c ON c.id_cliente=v.id_cliente
      WHERE v.saldo_pendiente>0 ${filtro}
      ORDER BY CASE WHEN v.estado_pago='VENCIDO' THEN 0 ELSE 1 END, v.fecha_vencimiento ASC, v.id_venta DESC`,params);
    res.json({success:true,cantidad:rows.length,cuentas:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al obtener cuentas por cobrar'});}
}

async function listarCuentasPagar(req,res){
  try{
    await asegurarEsquemaFinanzas(); await actualizarEstados();
    const estado=String(req.query.estado||'').trim().toUpperCase();
    const filtro=estado?` AND c.estado_pago = ?`:'';
    const params=estado?[estado]:[];
    const rows=await ejecutarConsulta(`
      SELECT c.id_compra,c.fecha,c.total,c.total_pagado,c.saldo_pendiente,c.fecha_vencimiento,c.estado_pago,c.metodo_pago,
             p.ruc_documento,p.razon_social proveedor,
             DATEDIFF(DAY, CAST(GETDATE() AS DATE), c.fecha_vencimiento) dias_para_vencer
      FROM Compras c INNER JOIN Proveedores p ON p.id_proveedor=c.id_proveedor
      WHERE c.saldo_pendiente>0 ${filtro}
      ORDER BY CASE WHEN c.estado_pago='VENCIDO' THEN 0 ELSE 1 END, c.fecha_vencimiento ASC, c.id_compra DESC`,params);
    res.json({success:true,cantidad:rows.length,cuentas:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al obtener cuentas por pagar'});}
}

async function fijarVencimiento(req,res,tipo){
  try{
    await asegurarEsquemaFinanzas();
    const id=Number(req.params.id); const fecha=String(req.body.fecha_vencimiento||'').trim();
    if(!Number.isInteger(id)||id<=0||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(fecha)) return res.status(400).json({success:false,mensaje:'ID o fecha de vencimiento inválidos'});
    const tabla=tipo==='VENTA'?'Ventas':'Compras'; const col=tipo==='VENTA'?'id_venta':'id_compra';
    await ejecutarConsulta(`UPDATE ${tabla} SET fecha_vencimiento=? WHERE ${col}=?`,[fecha,id]);
    await actualizarEstados();
    res.json({success:true,mensaje:'Fecha de vencimiento actualizada'});
  }catch(e){res.status(500).json({success:false,mensaje:'No se pudo actualizar el vencimiento'});}
}

async function registrarPago(req,res,tipo){
  try{
    await asegurarEsquemaFinanzas();
    const id=Number(req.params.id); const monto=dinero(req.body.monto); const metodo=normalizarMetodoPago(req.body.metodo_pago); const obs=String(req.body.observacion||'').trim().slice(0,300);
    if(!Number.isInteger(id)||id<=0||!Number.isFinite(monto)||monto<=0) return res.status(400).json({success:false,mensaje:'Datos de pago inválidos'});
    if(!metodo||metodo==='CREDITO') return res.status(400).json({success:false,mensaje:'Seleccione un método de pago efectivo para registrar el abono'});
    const idUsuario=Number(req.usuario.id_usuario);
    const esVenta=tipo==='VENTA'; const tabla=esVenta?'Ventas':'Compras'; const pk=esVenta?'id_venta':'id_compra'; const pagos=esVenta?'PagosVentas':'PagosProveedores'; const pagoPk=esVenta?'id_pago_venta':'id_pago_proveedor'; const ref=esVenta?'VENTA_CREDITO':'COMPRA_CREDITO'; const mov=esVenta?'INGRESO':'EGRESO';
    const entidad=await ejecutarConsulta(`SELECT ${pk} id,total,total_pagado,saldo_pendiente,estado_pago FROM ${tabla} WHERE ${pk}=?`,[id]);
    if(!entidad.length) return res.status(404).json({success:false,mensaje:esVenta?'Venta no encontrada':'Compra no encontrada'});
    const pendiente=dinero(entidad[0].saldo_pendiente);
    if(pendiente<=0) return res.status(409).json({success:false,mensaje:'La operación ya está pagada'});
    if(monto>pendiente) return res.status(400).json({success:false,mensaje:'El abono no puede superar el saldo pendiente',saldo_pendiente:pendiente});
    const cajas=await ejecutarConsulta(`SELECT TOP 1 id_caja,saldo_inicial FROM Caja WHERE estado='ABIERTA' ORDER BY id_caja DESC`);
    if(!cajas.length) return res.status(400).json({success:false,mensaje:'Debe existir una caja abierta para registrar el pago'});
    const idCaja=Number(cajas[0].id_caja);
    if(!esVenta){
      const sal=await ejecutarConsulta(`SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE -monto END),0) neto FROM MovimientosCaja WHERE id_caja=?`,[idCaja]);
      const disponible=dinero(Number(cajas[0].saldo_inicial)+Number(sal[0].neto||0));
      if(monto>disponible) return res.status(400).json({success:false,mensaje:'Saldo insuficiente en caja',saldo_actual:disponible});
    }
    const totalPagado=dinero(Number(entidad[0].total_pagado||0)+monto); const nuevoPendiente=dinero(Number(entidad[0].total)-totalPagado); const nuevoEstado=nuevoPendiente<=0?'PAGADO':'PARCIAL';
    const result=await ejecutarConsulta(`
      SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION;
      DECLARE @id_pago INT;
      INSERT INTO ${pagos}(${pk},id_caja,id_usuario,metodo_pago,monto,observacion,fecha)
      VALUES(?,?,?,?,?,?,GETDATE()); SET @id_pago=SCOPE_IDENTITY();
      INSERT INTO MovimientosCaja(id_caja,id_usuario,tipo_movimiento,concepto,monto,fecha,metodo_pago,referencia_tipo,referencia_id)
      VALUES(?,?,?,CONCAT(?,?,' - ',?),?,GETDATE(),?,?,?);
      UPDATE ${tabla} SET total_pagado=?,saldo_pendiente=?,estado_pago=? WHERE ${pk}=?;
      UPDATE Caja SET saldo_final = ISNULL(saldo_final,saldo_inicial) ${esVenta?'+':'-'} ? WHERE id_caja=?;
      COMMIT TRANSACTION; SELECT @id_pago ${pagoPk};
      END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;`,[
        id,idCaja,idUsuario,metodo,monto,obs||null,
        idCaja,idUsuario,mov,esVenta?'ABONO VENTA #':'PAGO COMPRA #',id,metodo,monto,metodo,ref,id,
        totalPagado,nuevoPendiente,nuevoEstado,id,monto,idCaja
      ]);
    res.status(201).json({success:true,mensaje:esVenta?'Abono registrado correctamente':'Pago a proveedor registrado correctamente',pago:{id_pago:result[0]?.[pagoPk],monto,metodo_pago:metodo,total_pagado:totalPagado,saldo_pendiente:nuevoPendiente,estado_pago:nuevoEstado}});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al registrar el pago'});}
}

async function historialPagos(req,res,tipo){
  try{
    await asegurarEsquemaFinanzas(); const id=Number(req.params.id); if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,mensaje:'ID inválido'});
    const esVenta=tipo==='VENTA'; const tabla=esVenta?'PagosVentas':'PagosProveedores'; const pk=esVenta?'id_venta':'id_compra';
    const rows=await ejecutarConsulta(`SELECT p.*,CONCAT(u.nombres,' ',u.apellidos) usuario FROM ${tabla} p INNER JOIN Usuarios u ON u.id_usuario=p.id_usuario WHERE p.${pk}=? ORDER BY p.fecha DESC`,[id]);
    res.json({success:true,pagos:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al obtener historial de pagos'});}
}

async function obtenerCuadreActual(req,res){
  try{
    await asegurarEsquemaFinanzas();
    const cajas=await ejecutarConsulta(`SELECT TOP 1 * FROM Caja WHERE estado='ABIERTA' ORDER BY id_caja DESC`);
    if(!cajas.length) return res.json({success:true,caja_abierta:false,cuadre:null});
    const c=cajas[0];
    const [tot,metodos,manuales] = await Promise.all([
      ejecutarConsulta(`SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END),0) ingresos,ISNULL(SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END),0) egresos FROM MovimientosCaja WHERE id_caja=?`,[c.id_caja]),
      ejecutarConsulta(`SELECT ISNULL(metodo_pago,'NO_ESPECIFICADO') metodo_pago,ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END),0) ingresos,ISNULL(SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END),0) egresos FROM MovimientosCaja WHERE id_caja=? GROUP BY ISNULL(metodo_pago,'NO_ESPECIFICADO')`,[c.id_caja]),
      ejecutarConsulta(`SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END),0) ingresos_manuales,ISNULL(SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END),0) egresos_manuales FROM MovimientosCaja WHERE id_caja=? AND referencia_tipo IS NULL`,[c.id_caja])
    ]);
    const ingresos=dinero(tot[0].ingresos), egresos=dinero(tot[0].egresos), esperado=dinero(Number(c.saldo_inicial)+ingresos-egresos);
    res.json({success:true,caja_abierta:true,cuadre:{id_caja:c.id_caja,fecha_apertura:c.fecha_apertura,saldo_inicial:dinero(c.saldo_inicial),ingresos,egresos,saldo_esperado:esperado,por_metodo:metodos,manuales:manuales[0]}});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al obtener el cuadre'});}
}

module.exports={
  resumenFinanciero,listarCuentasCobrar,listarCuentasPagar,
  fijarVencimientoVenta:(req,res)=>fijarVencimiento(req,res,'VENTA'),
  fijarVencimientoCompra:(req,res)=>fijarVencimiento(req,res,'COMPRA'),
  registrarPagoVenta:(req,res)=>registrarPago(req,res,'VENTA'),
  registrarPagoProveedor:(req,res)=>registrarPago(req,res,'COMPRA'),
  historialPagosVenta:(req,res)=>historialPagos(req,res,'VENTA'),
  historialPagosProveedor:(req,res)=>historialPagos(req,res,'COMPRA'),
  obtenerCuadreActual
};
