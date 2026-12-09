const { ejecutarConsulta } = require('../config/db');
const { asegurarEsquemaAbastecimiento, calcularEstadoProveedorMetricas } = require('../services/abastecimiento.service');
const { asegurarEsquemaInventario } = require('../services/inventario.service');
const { asegurarEsquemaFinanzas } = require('../services/finanzas.service');
const { asegurarEsquemaAlmacen } = require('../services/almacen.service');
const { normalizarMetodoPago, requiereCaja } = require('../services/pagos.service');

const dinero = v => Number(Number(v || 0).toFixed(2));
const entero = v => Number.isInteger(Number(v)) ? Number(v) : NaN;

function fechaValida(v) {
  return !v || /^\d{4}-\d{2}-\d{2}$/.test(String(v));
}

async function listarOrdenes(req, res) {
  try {
    await asegurarEsquemaAbastecimiento();
    const buscar = `%${String(req.query.buscar || '').trim()}%`;
    const estado = String(req.query.estado || '').trim().toUpperCase();
    const params = [buscar, buscar, buscar];
    let filtro = '';
    if (estado) { filtro = ' AND oc.estado = ?'; params.push(estado); }
    const rows = await ejecutarConsulta(`
      SELECT oc.id_orden,oc.numero_orden,oc.fecha_emision,oc.fecha_entrega_estimada,oc.subtotal,oc.igv,oc.total,oc.estado,
             oc.condiciones_pago,oc.observaciones,p.id_proveedor,p.ruc_documento,p.razon_social proveedor,
             CONCAT(us.nombres,' ',us.apellidos) solicitado_por,
             CONCAT(ua.nombres,' ',ua.apellidos) aprobado_por,
             ISNULL((SELECT SUM(d.cantidad_solicitada) FROM OrdenCompraDetalle d WHERE d.id_orden=oc.id_orden),0) unidades_solicitadas,
             ISNULL((SELECT SUM(d.cantidad_recibida) FROM OrdenCompraDetalle d WHERE d.id_orden=oc.id_orden),0) unidades_recibidas
      FROM OrdenesCompra oc
      INNER JOIN Proveedores p ON p.id_proveedor=oc.id_proveedor
      INNER JOIN Usuarios us ON us.id_usuario=oc.id_usuario_solicita
      LEFT JOIN Usuarios ua ON ua.id_usuario=oc.id_usuario_aprueba
      WHERE (oc.numero_orden LIKE ? OR p.ruc_documento LIKE ? OR p.razon_social LIKE ?) ${filtro}
      ORDER BY oc.id_orden DESC`, params);
    res.json({ success:true, cantidad:rows.length, ordenes:rows });
  } catch (e) {
    console.error(e); res.status(500).json({ success:false, mensaje:'Error al obtener órdenes de compra' });
  }
}

async function obtenerOrden(req, res) {
  try {
    await asegurarEsquemaAbastecimiento();
    const id = entero(req.params.id);
    if (!id || id <= 0) return res.status(400).json({success:false,mensaje:'ID inválido'});
    const cab = await ejecutarConsulta(`
      SELECT oc.*,p.ruc_documento,p.razon_social proveedor,p.telefono,p.correo,
             CONCAT(us.nombres,' ',us.apellidos) solicitado_por,
             CONCAT(ua.nombres,' ',ua.apellidos) aprobado_por
      FROM OrdenesCompra oc INNER JOIN Proveedores p ON p.id_proveedor=oc.id_proveedor
      INNER JOIN Usuarios us ON us.id_usuario=oc.id_usuario_solicita
      LEFT JOIN Usuarios ua ON ua.id_usuario=oc.id_usuario_aprueba
      WHERE oc.id_orden=?`,[id]);
    if (!cab.length) return res.status(404).json({success:false,mensaje:'Orden no encontrada'});
    const detalle = await ejecutarConsulta(`
      SELECT d.id_detalle,d.id_producto,p.codigo,p.nombre producto,d.cantidad_solicitada,d.cantidad_recibida,
             d.cantidad_solicitada-d.cantidad_recibida cantidad_pendiente,d.costo_unitario,d.subtotal
      FROM OrdenCompraDetalle d INNER JOIN Productos p ON p.id_producto=d.id_producto
      WHERE d.id_orden=? ORDER BY d.id_detalle`,[id]);
    const recepciones = await ejecutarConsulta(`
      SELECT r.id_recepcion,r.fecha_recepcion,r.numero_guia,r.estado,r.observaciones,r.id_compra,
             CONCAT(u.nombres,' ',u.apellidos) recibido_por,
             ISNULL((SELECT SUM(rd.cantidad_recibida) FROM RecepcionCompraDetalle rd WHERE rd.id_recepcion=r.id_recepcion),0) unidades
      FROM RecepcionesCompra r INNER JOIN Usuarios u ON u.id_usuario=r.id_usuario
      WHERE r.id_orden=? ORDER BY r.id_recepcion DESC`,[id]);
    res.json({success:true,orden:{...cab[0],detalle,recepciones}});
  } catch(e){ console.error(e); res.status(500).json({success:false,mensaje:'Error al obtener la orden'}); }
}

async function crearOrden(req,res){
  try{
    await asegurarEsquemaAbastecimiento();
    const idProveedor=entero(req.body.id_proveedor);
    const productos=Array.isArray(req.body.productos)?req.body.productos:[];
    const fechaEntrega=String(req.body.fecha_entrega_estimada||'').trim()||null;
    const condiciones=String(req.body.condiciones_pago||'').trim().slice(0,300)||null;
    const observaciones=String(req.body.observaciones||'').trim().slice(0,1000)||null;
    if(!idProveedor||idProveedor<=0||!productos.length) return res.status(400).json({success:false,mensaje:'Proveedor y productos son obligatorios'});
    if(!fechaValida(fechaEntrega)) return res.status(400).json({success:false,mensaje:'Fecha de entrega inválida'});
    const prov=await ejecutarConsulta(`SELECT id_proveedor,estado FROM Proveedores WHERE id_proveedor=?`,[idProveedor]);
    if(!prov.length) return res.status(404).json({success:false,mensaje:'Proveedor no encontrado'});
    if(!prov[0].estado) return res.status(400).json({success:false,mensaje:'El proveedor está desactivado'});
    const ids=new Set(), det=[]; let subtotal=0;
    for(const item of productos){
      const idProducto=entero(item.id_producto), cantidad=entero(item.cantidad), costo=dinero(item.costo_unitario);
      if(!idProducto||idProducto<=0||!cantidad||cantidad<=0||!Number.isFinite(costo)||costo<0) return res.status(400).json({success:false,mensaje:'Detalle de producto inválido'});
      if(ids.has(idProducto)) return res.status(400).json({success:false,mensaje:'No repita productos en la orden'}); ids.add(idProducto);
      const p=await ejecutarConsulta(`SELECT id_producto,nombre,estado FROM Productos WHERE id_producto=?`,[idProducto]);
      if(!p.length||!p[0].estado) return res.status(400).json({success:false,mensaje:`Producto ${idProducto} no disponible`});
      const sub=dinero(cantidad*costo); subtotal=dinero(subtotal+sub); det.push({idProducto,cantidad,costo,sub});
    }
    const igv=dinero(subtotal*0.18), total=dinero(subtotal+igv), idUsuario=Number(req.usuario.id_usuario);
    let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; DECLARE @id INT;
      INSERT INTO OrdenesCompra(numero_orden,id_proveedor,id_usuario_solicita,fecha_entrega_estimada,subtotal,igv,total,estado,condiciones_pago,observaciones)
      VALUES(CONCAT('TMP-',NEWID()),?,?,?,?,?,?,'SOLICITADA',?,?); SET @id=SCOPE_IDENTITY();
      UPDATE OrdenesCompra SET numero_orden=CONCAT('OC-',YEAR(GETDATE()),'-',RIGHT('000000'+CAST(@id AS VARCHAR(6)),6)) WHERE id_orden=@id;`;
    const params=[idProveedor,idUsuario,fechaEntrega,subtotal,igv,total,condiciones,observaciones];
    for(const d of det){ sql+=` INSERT INTO OrdenCompraDetalle(id_orden,id_producto,cantidad_solicitada,cantidad_recibida,costo_unitario,subtotal) VALUES(@id,?,?,0,?,?);`; params.push(d.idProducto,d.cantidad,d.costo,d.sub); }
    sql+=` COMMIT TRANSACTION; SELECT id_orden,numero_orden,estado,total FROM OrdenesCompra WHERE id_orden=@id; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;`;
    const result=await ejecutarConsulta(sql,params);
    res.status(201).json({success:true,mensaje:'Orden de compra creada',orden:result[0]});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al crear la orden de compra'});}
}

async function aprobarOrden(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); const id=entero(req.params.id);
    const rows=await ejecutarConsulta(`SELECT estado FROM OrdenesCompra WHERE id_orden=?`,[id]);
    if(!rows.length) return res.status(404).json({success:false,mensaje:'Orden no encontrada'});
    if(rows[0].estado!=='SOLICITADA') return res.status(409).json({success:false,mensaje:'Solo se pueden aprobar órdenes SOLICITADAS'});
    await ejecutarConsulta(`UPDATE OrdenesCompra SET estado='APROBADA',id_usuario_aprueba=?,fecha_aprobacion=GETDATE() WHERE id_orden=?`,[Number(req.usuario.id_usuario),id]);
    res.json({success:true,mensaje:'Orden aprobada'});
  }catch(e){res.status(500).json({success:false,mensaje:'No se pudo aprobar la orden'});}
}

async function cancelarOrden(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); const id=entero(req.params.id);
    const rows=await ejecutarConsulta(`SELECT estado FROM OrdenesCompra WHERE id_orden=?`,[id]);
    if(!rows.length) return res.status(404).json({success:false,mensaje:'Orden no encontrada'});
    if(['PARCIAL','RECIBIDA'].includes(rows[0].estado)) return res.status(409).json({success:false,mensaje:'No se puede cancelar una orden con mercadería recibida'});
    await ejecutarConsulta(`UPDATE OrdenesCompra SET estado='CANCELADA',fecha_cierre=GETDATE() WHERE id_orden=?`,[id]);
    res.json({success:true,mensaje:'Orden cancelada'});
  }catch(e){res.status(500).json({success:false,mensaje:'No se pudo cancelar la orden'});}
}

async function registrarRecepcion(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); await asegurarEsquemaInventario(); await asegurarEsquemaAlmacen();
    const idOrden=entero(req.params.id), items=Array.isArray(req.body.productos)?req.body.productos:[];
    const guia=String(req.body.numero_guia||'').trim().slice(0,60)||null;
    const observaciones=String(req.body.observaciones||'').trim().slice(0,1000)||null;
    if(!idOrden||idOrden<=0||!items.length) return res.status(400).json({success:false,mensaje:'Orden y productos son obligatorios'});
    const orden=await ejecutarConsulta(`SELECT id_orden,estado FROM OrdenesCompra WHERE id_orden=?`,[idOrden]);
    if(!orden.length) return res.status(404).json({success:false,mensaje:'Orden no encontrada'});
    if(!['APROBADA','PARCIAL'].includes(orden[0].estado)) return res.status(409).json({success:false,mensaje:'La orden debe estar APROBADA o PARCIAL para recibir mercadería'});
    const detalle=await ejecutarConsulta(`SELECT id_detalle,id_producto,cantidad_solicitada,cantidad_recibida FROM OrdenCompraDetalle WHERE id_orden=?`,[idOrden]);
    const map=new Map(detalle.map(d=>[Number(d.id_detalle),d])); const usados=new Set(), normal=[]; let observado=false;
    for(const item of items){
      const idDetalle=entero(item.id_detalle), cant=entero(item.cantidad_recibida); const calidad=String(item.estado_calidad||'CONFORME').toUpperCase();
      const obs=String(item.observacion||'').trim().slice(0,500)||null; const d=map.get(idDetalle);
      if(!d||usados.has(idDetalle)||!cant||cant<=0) return res.status(400).json({success:false,mensaje:'Detalle de recepción inválido'}); usados.add(idDetalle);
      const pendiente=Number(d.cantidad_solicitada)-Number(d.cantidad_recibida); if(cant>pendiente) return res.status(400).json({success:false,mensaje:'La recepción no puede superar la cantidad pendiente'});
      if(!['CONFORME','OBSERVADO'].includes(calidad)) return res.status(400).json({success:false,mensaje:'Estado de calidad inválido'});
      const lote=String(item.lote||'').trim().slice(0,80)||null, serie=String(item.serie||'').trim().slice(0,120)||null;
      const vence=item.fecha_vencimiento&&/^\d{4}-\d{2}-\d{2}$/.test(String(item.fecha_vencimiento))?String(item.fecha_vencimiento):null;
      if(calidad==='OBSERVADO') observado=true;
      normal.push({idDetalle,idProducto:Number(d.id_producto),cant,previo:Number(d.cantidad_recibida),calidad,obs,lote,serie,vence});
    }
    const idUsuario=Number(req.usuario.id_usuario); const estadoRecepcion=observado?'CON_OBSERVACIONES':'CONFORME';
    let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; DECLARE @idR INT; DECLARE @almPrincipal INT=(SELECT TOP 1 id_almacen FROM Almacenes WHERE es_principal=1);
      IF @almPrincipal IS NULL THROW 51020,'No existe almacén principal',1;
      IF NOT EXISTS(SELECT 1 FROM OrdenesCompra WITH(UPDLOCK,HOLDLOCK) WHERE id_orden=? AND estado IN ('APROBADA','PARCIAL')) THROW 53104,'Orden no disponible',1;
      INSERT INTO RecepcionesCompra(id_orden,id_usuario,numero_guia,estado,observaciones) VALUES(?,?,?,?,?); SET @idR=SCOPE_IDENTITY();`;
    const params=[idOrden,idOrden,idUsuario,guia,estadoRecepcion,observaciones]; let idx=0;
    for(const it of normal){ idx++; sql+=`
      DECLARE @s${idx} INT; DECLARE @wa${idx} INT;
      SELECT @s${idx}=stock FROM Productos WITH (UPDLOCK,ROWLOCK) WHERE id_producto=?;
      SELECT @wa${idx}=stock FROM StockAlmacen WITH(UPDLOCK,ROWLOCK) WHERE id_almacen=@almPrincipal AND id_producto=?;
      IF @s${idx} IS NULL OR @wa${idx} IS NULL THROW 53104,'Stock no inicializado',1;
      UPDATE OrdenCompraDetalle SET cantidad_recibida=cantidad_recibida+? WHERE id_detalle=? AND id_orden=? AND cantidad_recibida=? AND cantidad_recibida+?<=cantidad_solicitada;
      IF @@ROWCOUNT<>1 THROW 53104,'La recepcion cambio; recargue la orden',1;
      INSERT INTO RecepcionCompraDetalle(id_recepcion,id_detalle_orden,id_producto,cantidad_recibida,estado_calidad,observacion,lote,serie,fecha_vencimiento) VALUES(@idR,?,?,?,?,?,?,?,?);
      EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=1;
      UPDATE StockAlmacen SET stock=stock+?,fecha_actualizacion=GETDATE() WHERE id_almacen=@almPrincipal AND id_producto=?;
      UPDATE Productos SET stock=stock+? WHERE id_producto=?;
      EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0;
      INSERT INTO MovimientosAlmacen(id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo)
      VALUES(@almPrincipal,?,?,'RECEPCION_COMPRA',?,@wa${idx},@wa${idx}+?,'RECEPCION_COMPRA',@idR,?,'Recepción de orden de compra'); DECLARE @ma${idx} INT=SCOPE_IDENTITY();
      IF ? IS NOT NULL OR ? IS NOT NULL INSERT INTO TrazabilidadInventario(id_movimiento_almacen,lote,serie,fecha_vencimiento,cantidad) VALUES(@ma${idx},?,?,?,?);
      INSERT INTO KardexInventario(id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,descripcion,fecha)
      VALUES(?,?,'ENTRADA_RECEPCION',?,@s${idx},@s${idx}+?,'RECEPCION_COMPRA',@idR,CONCAT('Recepción de orden #',?),GETDATE());`;
      params.push(it.idProducto,it.idProducto,it.cant,it.idDetalle,idOrden,it.previo,it.cant,it.idDetalle,it.idProducto,it.cant,it.calidad,it.obs,it.lote,it.serie,it.vence,it.cant,it.idProducto,it.cant,it.idProducto,it.idProducto,idUsuario,it.cant,it.cant,guia,it.lote,it.serie,it.lote,it.serie,it.vence,it.cant,it.idProducto,idUsuario,it.cant,it.cant,idOrden);
    }
    sql+=`
      UPDATE OrdenesCompra SET estado=CASE WHEN NOT EXISTS(SELECT 1 FROM OrdenCompraDetalle WHERE id_orden=? AND cantidad_recibida<cantidad_solicitada) THEN 'RECIBIDA' ELSE 'PARCIAL' END,
        fecha_cierre=CASE WHEN NOT EXISTS(SELECT 1 FROM OrdenCompraDetalle WHERE id_orden=? AND cantidad_recibida<cantidad_solicitada) THEN GETDATE() ELSE NULL END WHERE id_orden=?;
      COMMIT TRANSACTION; SELECT @idR id_recepcion; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0; THROW; END CATCH;`;
    params.push(idOrden,idOrden,idOrden);
    const result=await ejecutarConsulta(sql,params);
    res.status(201).json({success:true,mensaje:'Recepción registrada, trazabilidad guardada e inventario actualizado',id_recepcion:Number(result[0]?.id_recepcion),estado:estadoRecepcion});
  }catch(e){if(Number(e.number)===53104)return res.status(409).json({success:false,mensaje:'La orden o el stock cambiaron. Recarga y verifica la recepción.'});console.error(e);res.status(500).json({success:false,mensaje:'Error al registrar recepción'});}
}

async function convertirRecepcionACompra(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); await asegurarEsquemaFinanzas();
    const idRecepcion=entero(req.params.id); const metodo=normalizarMetodoPago(req.body.metodo_pago); const diasCredito=Math.max(1,Math.min(365,entero(req.body.dias_credito)||30));
    if(!idRecepcion||idRecepcion<=0||!metodo) return res.status(400).json({success:false,mensaje:'Recepción o método de pago inválido'});
    const cab=await ejecutarConsulta(`SELECT r.id_recepcion,r.id_orden,r.id_compra,o.id_proveedor FROM RecepcionesCompra r INNER JOIN OrdenesCompra o ON o.id_orden=r.id_orden WHERE r.id_recepcion=?`,[idRecepcion]);
    if(!cab.length) return res.status(404).json({success:false,mensaje:'Recepción no encontrada'});
    if(cab[0].id_compra) return res.status(409).json({success:false,mensaje:'Esta recepción ya fue registrada como compra',id_compra:cab[0].id_compra});
    const det=await ejecutarConsulta(`SELECT rd.id_producto,rd.cantidad_recibida,od.costo_unitario FROM RecepcionCompraDetalle rd INNER JOIN OrdenCompraDetalle od ON od.id_detalle=rd.id_detalle_orden WHERE rd.id_recepcion=?`,[idRecepcion]);
    if(!det.length) return res.status(400).json({success:false,mensaje:'La recepción no contiene productos'});
    let subtotal=0; for(const d of det) subtotal=dinero(subtotal+Number(d.cantidad_recibida)*Number(d.costo_unitario)); const igv=dinero(subtotal*0.18), total=dinero(subtotal+igv);
    let idCaja=null;
    if(requiereCaja(metodo)){
      const cajas=await ejecutarConsulta(`SELECT TOP 1 id_caja,saldo_inicial FROM Caja WHERE estado='ABIERTA' ORDER BY id_caja DESC`); if(!cajas.length) return res.status(400).json({success:false,mensaje:'Debe abrir una caja para registrar una compra pagada'});
      idCaja=Number(cajas[0].id_caja); const mov=await ejecutarConsulta(`SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE -monto END),0) neto FROM MovimientosCaja WHERE id_caja=?`,[idCaja]);
      const disponible=dinero(Number(cajas[0].saldo_inicial)+Number(mov[0].neto||0)); if(total>disponible) return res.status(400).json({success:false,mensaje:'Saldo insuficiente en caja',saldo_actual:disponible,monto_compra:total});
    }
    const idUsuario=Number(req.usuario.id_usuario), esCredito=metodo==='CREDITO';
    const fechaVencimientoSql = esCredito
      ? `DATEADD(DAY,${diasCredito},CAST(GETDATE() AS DATE))`
      : 'NULL';
    let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; DECLARE @idC INT;
      IF NOT EXISTS(SELECT 1 FROM RecepcionesCompra WITH(UPDLOCK,HOLDLOCK) WHERE id_recepcion=? AND id_compra IS NULL) THROW 53105,'Recepcion ya convertida',1;
      ${idCaja?`DECLARE @cajaGuard INT=?, @saldoGuard DECIMAL(19,2), @montoGuard DECIMAL(12,2)=?;
      SELECT @saldoGuard=saldo_inicial FROM Caja WITH(UPDLOCK,HOLDLOCK) WHERE id_caja=@cajaGuard AND estado='ABIERTA';
      IF @saldoGuard IS NULL THROW 53103,'Caja cerrada',1;
      SELECT @saldoGuard=@saldoGuard+ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE -monto END),0) FROM MovimientosCaja WITH(UPDLOCK,HOLDLOCK) WHERE id_caja=@cajaGuard;
      IF @saldoGuard<@montoGuard THROW 53103,'Saldo insuficiente',1;`:''}
      INSERT INTO Compras(id_proveedor,id_usuario,fecha,subtotal,igv,total,metodo_pago,estado,total_pagado,saldo_pendiente,fecha_vencimiento,estado_pago,id_orden_compra,id_recepcion_compra,stock_aplicado)
      VALUES(?,?,GETDATE(),?,?,?,?,'REGISTRADA',?,?,${fechaVencimientoSql},?,?,?,1); SET @idC=SCOPE_IDENTITY();`;
    const params=[idRecepcion,...(idCaja?[idCaja,total]:[]),Number(cab[0].id_proveedor),idUsuario,subtotal,igv,total,metodo,esCredito?0:total,esCredito?total:0,esCredito?'PENDIENTE':'PAGADO',Number(cab[0].id_orden),idRecepcion];
    for(const d of det){ sql+=` INSERT INTO DetalleCompra(id_compra,id_producto,cantidad,costo_unitario,subtotal) VALUES(@idC,?,?,?,?);`; params.push(Number(d.id_producto),Number(d.cantidad_recibida),dinero(d.costo_unitario),dinero(Number(d.cantidad_recibida)*Number(d.costo_unitario))); }
    if(idCaja){
      sql+=` INSERT INTO MovimientosCaja(id_caja,id_usuario,tipo_movimiento,concepto,monto,fecha,metodo_pago,referencia_tipo,referencia_id) VALUES(?,?,'EGRESO',CONCAT('Compra desde recepción #',?),?,GETDATE(),?,'COMPRA',@idC); UPDATE Caja SET saldo_final=@saldoGuard-@montoGuard WHERE id_caja=@cajaGuard;`;
      params.push(idCaja,idUsuario,idRecepcion,total,metodo);
    }
    sql+=` UPDATE RecepcionesCompra SET id_compra=@idC WHERE id_recepcion=?; COMMIT TRANSACTION; SELECT @idC id_compra; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;`; params.push(idRecepcion);
    const result=await ejecutarConsulta(sql,params);
    res.status(201).json({success:true,mensaje:'Recepción registrada como compra sin duplicar stock',id_compra:Number(result[0]?.id_compra),total,estado_pago:esCredito?'PENDIENTE':'PAGADO'});
  }catch(e){if([53103,53105].includes(Number(e.number)))return res.status(409).json({success:false,mensaje:'Recepción ya procesada o caja no disponible. Recarga antes de repetir.'});console.error(e);res.status(500).json({success:false,mensaje:'Error al registrar la recepción como compra'});}
}

async function registrarEvaluacion(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); const id=entero(req.params.id), idOrden=req.body.id_orden?entero(req.body.id_orden):null;
    const calidad=entero(req.body.calidad),cumplimiento=entero(req.body.cumplimiento),atencion=entero(req.body.atencion),precio=entero(req.body.precio);
    const comentario=String(req.body.comentario||'').trim().slice(0,1000)||null;
    if(!id||[calidad,cumplimiento,atencion,precio].some(v=>!v||v<1||v>5)) return res.status(400).json({success:false,mensaje:'Calificaciones deben estar entre 1 y 5'});
    const prov=await ejecutarConsulta(`SELECT id_proveedor FROM Proveedores WHERE id_proveedor=?`,[id]); if(!prov.length) return res.status(404).json({success:false,mensaje:'Proveedor no encontrado'});
    if(idOrden){const o=await ejecutarConsulta(`SELECT id_orden FROM OrdenesCompra WHERE id_orden=? AND id_proveedor=?`,[idOrden,id]); if(!o.length) return res.status(400).json({success:false,mensaje:'La orden no pertenece al proveedor'});}
    await ejecutarConsulta(`INSERT INTO EvaluacionesProveedor(id_proveedor,id_orden,id_usuario,calidad,cumplimiento,atencion,precio,comentario) VALUES(?,?,?,?,?,?,?,?)`,[id,idOrden,Number(req.usuario.id_usuario),calidad,cumplimiento,atencion,precio,comentario]);
    res.status(201).json({success:true,mensaje:'Evaluación de proveedor registrada'});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al registrar evaluación'});}
}

async function obtenerEvaluacion(req,res){
  try{
    await asegurarEsquemaAbastecimiento(); const id=entero(req.params.id); if(!id) return res.status(400).json({success:false,mensaje:'ID inválido'});
    const prov=await ejecutarConsulta(`SELECT id_proveedor,ruc_documento,razon_social,estado FROM Proveedores WHERE id_proveedor=?`,[id]); if(!prov.length) return res.status(404).json({success:false,mensaje:'Proveedor no encontrado'});
    const [ops,evs,hist]=await Promise.all([
      ejecutarConsulta(`SELECT COUNT(DISTINCT o.id_orden) ordenes,
        COUNT(DISTINCT CASE WHEN o.estado='RECIBIDA' THEN o.id_orden END) ordenes_recibidas,
        COUNT(DISTINCT CASE WHEN o.estado='RECIBIDA' AND o.fecha_entrega_estimada IS NOT NULL AND CAST(o.fecha_cierre AS DATE)>o.fecha_entrega_estimada THEN o.id_orden END) entregas_tarde,
        COUNT(DISTINCT CASE WHEN r.estado='CON_OBSERVACIONES' THEN r.id_recepcion END) recepciones_observadas,
        ISNULL(SUM(CASE WHEN o.estado<>'CANCELADA' THEN o.total ELSE 0 END),0) monto_ordenado
        FROM OrdenesCompra o LEFT JOIN RecepcionesCompra r ON r.id_orden=o.id_orden WHERE o.id_proveedor=?`,[id]),
      ejecutarConsulta(`SELECT COUNT(*) evaluaciones,ISNULL(AVG(CAST((calidad+cumplimiento+atencion+precio)/4.0 AS DECIMAL(10,2))),0) promedio,
        ISNULL(AVG(CAST(calidad AS DECIMAL(10,2))),0) calidad,ISNULL(AVG(CAST(cumplimiento AS DECIMAL(10,2))),0) cumplimiento,
        ISNULL(AVG(CAST(atencion AS DECIMAL(10,2))),0) atencion,ISNULL(AVG(CAST(precio AS DECIMAL(10,2))),0) precio FROM EvaluacionesProveedor WHERE id_proveedor=?`,[id]),
      ejecutarConsulta(`SELECT TOP 20 e.*,o.numero_orden,CONCAT(u.nombres,' ',u.apellidos) usuario FROM EvaluacionesProveedor e LEFT JOIN OrdenesCompra o ON o.id_orden=e.id_orden INNER JOIN Usuarios u ON u.id_usuario=e.id_usuario WHERE e.id_proveedor=? ORDER BY e.fecha DESC`,[id])
    ]);
    const operativo=ops[0], evals=evs[0]; const ordenes=Math.max(1,Number(operativo.ordenes||0));
    const scoreOperativo=Math.max(1,5-(Number(operativo.entregas_tarde||0)/ordenes)*2-(Number(operativo.recepciones_observadas||0)/ordenes)*2);
    const promedioManual=Number(evals.promedio||0); const score=dinero(promedioManual>0?promedioManual*0.7+scoreOperativo*0.3:scoreOperativo);
    const clasificacion=calcularEstadoProveedorMetricas({promedio:score,entregas_tarde:operativo.entregas_tarde,recepciones_observadas:operativo.recepciones_observadas});
    res.json({success:true,proveedor:prov[0],metricas:{...operativo,...evals,score_operativo:dinero(scoreOperativo),score_final:score,clasificacion},historial:hist});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al evaluar proveedor'});}
}

module.exports={listarOrdenes,obtenerOrden,crearOrden,aprobarOrden,cancelarOrden,registrarRecepcion,convertirRecepcionACompra,registrarEvaluacion,obtenerEvaluacion};
