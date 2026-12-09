const { ejecutarConsulta } = require('../config/db');
const { asegurarEsquemaAlmacen, contarAdministradoresAlternos } = require('../services/almacen.service');

const entero=v=>Number.isInteger(Number(v))?Number(v):null;
const texto=(v,n=500)=>String(v??'').trim().slice(0,n)||null;
const fechaValida=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v):null;

async function resumen(req,res){
  try{
    await asegurarEsquemaAlmacen();
    const r=await ejecutarConsulta(`
      SELECT
        (SELECT COUNT(*) FROM dbo.Almacenes WHERE estado=1) almacenes,
        (SELECT ISNULL(SUM(stock),0) FROM dbo.StockAlmacen) unidades,
        (SELECT COUNT(*) FROM dbo.AjustesInventario WHERE estado='SOLICITADO') ajustes_pendientes,
        (SELECT COUNT(*) FROM dbo.TransferenciasAlmacen WHERE estado IN ('SOLICITADA','APROBADA')) transferencias_pendientes,
        (SELECT COUNT(*) FROM dbo.InventariosFisicos WHERE estado IN ('EN_CONTEO','PENDIENTE_APROBACION')) inventarios_abiertos
    `);
    res.json({success:true,resumen:r[0]||{}});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al obtener resumen de almacén'});}
}

async function listarAlmacenes(req,res){
  try{
    await asegurarEsquemaAlmacen();
    const rows=await ejecutarConsulta(`
      SELECT a.id_almacen,a.codigo,a.nombre,a.direccion,a.es_principal,a.estado,a.fecha_registro,
             ISNULL(SUM(s.stock),0) unidades,COUNT(CASE WHEN s.stock>0 THEN 1 END) productos_con_stock
      FROM dbo.Almacenes a
      LEFT JOIN dbo.StockAlmacen s ON s.id_almacen=a.id_almacen
      GROUP BY a.id_almacen,a.codigo,a.nombre,a.direccion,a.es_principal,a.estado,a.fecha_registro
      ORDER BY a.es_principal DESC,a.nombre
    `);
    res.json({success:true,almacenes:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al listar almacenes'});}
}

async function crearAlmacen(req,res){
  try{
    await asegurarEsquemaAlmacen();
    const codigo=String(req.body.codigo||'').trim().toUpperCase().slice(0,20), nombre=texto(req.body.nombre,120), direccion=texto(req.body.direccion,250);
    if(!codigo||!nombre)return res.status(400).json({success:false,mensaje:'Código y nombre son obligatorios'});
    const dup=await ejecutarConsulta(`SELECT 1 x FROM dbo.Almacenes WHERE codigo=?`,[codigo]);
    if(dup.length)return res.status(409).json({success:false,mensaje:'Ya existe un almacén con ese código'});
    const r=await ejecutarConsulta(`
      INSERT INTO dbo.Almacenes(codigo,nombre,direccion,es_principal,estado) VALUES(?,?,?,0,1);
      DECLARE @id INT=SCOPE_IDENTITY();
      INSERT INTO dbo.StockAlmacen(id_almacen,id_producto,stock) SELECT @id,id_producto,0 FROM dbo.Productos;
      SELECT @id id_almacen;
    `,[codigo,nombre,direccion]);
    res.status(201).json({success:true,mensaje:'Almacén creado',id_almacen:Number(r[0]?.id_almacen)});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al crear almacén'});}
}

async function actualizarAlmacen(req,res){
  try{
    await asegurarEsquemaAlmacen(); const id=entero(req.params.id); if(!id||id<=0)return res.status(400).json({success:false,mensaje:'Almacén inválido'});
    const actual=await ejecutarConsulta(`SELECT * FROM dbo.Almacenes WHERE id_almacen=?`,[id]); if(!actual.length)return res.status(404).json({success:false,mensaje:'Almacén no encontrado'});
    const nombre=texto(req.body.nombre,120)||actual[0].nombre,direccion=texto(req.body.direccion,250),estado=req.body.estado===undefined?Number(actual[0].estado):req.body.estado?1:0;
    if(Number(actual[0].es_principal)===1&&estado===0)return res.status(409).json({success:false,mensaje:'El almacén principal no puede desactivarse'});
    if(!estado){const s=await ejecutarConsulta(`SELECT ISNULL(SUM(stock),0) stock FROM dbo.StockAlmacen WHERE id_almacen=?`,[id]);if(Number(s[0]?.stock||0)>0)return res.status(409).json({success:false,mensaje:'No puede desactivar un almacén que todavía tiene stock'});}
    await ejecutarConsulta(`UPDATE dbo.Almacenes SET nombre=?,direccion=?,estado=? WHERE id_almacen=?`,[nombre,direccion,estado,id]);
    res.json({success:true,mensaje:'Almacén actualizado'});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al actualizar almacén'});}
}

async function listarExistencias(req,res){
  try{
    const filtro=req.query.id_almacen;
    const id=filtro===undefined||filtro===''?0:entero(filtro);
    if (id===null||id<0||id>2147483647||Array.isArray(filtro)||typeof filtro==='object') return res.status(400).json({success:false,mensaje:'Almacén inválido'});
    await asegurarEsquemaAlmacen(); const buscar=`%${String(req.query.buscar||'').trim()}%`;
    const rows=await ejecutarConsulta(`
      SELECT s.id_almacen,a.codigo codigo_almacen,a.nombre almacen,s.id_producto,p.codigo,p.nombre,c.nombre categoria,
             s.stock,p.stock stock_total,p.stock_minimo,
             CASE WHEN s.stock<=p.stock_minimo THEN 1 ELSE 0 END alerta
      FROM dbo.StockAlmacen s
      INNER JOIN dbo.Almacenes a ON a.id_almacen=s.id_almacen
      INNER JOIN dbo.Productos p ON p.id_producto=s.id_producto
      LEFT JOIN dbo.Categorias c ON c.id_categoria=p.id_categoria
      WHERE a.estado=1 AND p.estado=1 AND (? = 0 OR s.id_almacen=?)
        AND (p.codigo LIKE ? OR p.nombre LIKE ? OR ISNULL(c.nombre,'') LIKE ?)
      ORDER BY a.es_principal DESC,a.nombre,p.nombre
    `,[id,id,buscar,buscar,buscar]);
    res.json({success:true,cantidad:rows.length,existencias:rows});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al consultar existencias'});}
}

async function listarMovimientos(req,res){
  try{
    await asegurarEsquemaAlmacen(); const id=entero(req.query.id_almacen),prod=entero(req.query.id_producto);
    const rows=await ejecutarConsulta(`
      SELECT TOP 500 m.*,a.nombre almacen,p.codigo,p.nombre producto,
             CONCAT(ISNULL(u.nombres,'Sistema'),' ',ISNULL(u.apellidos,'')) usuario,
             t.lote,t.serie,t.fecha_vencimiento
      FROM dbo.MovimientosAlmacen m
      INNER JOIN dbo.Almacenes a ON a.id_almacen=m.id_almacen
      INNER JOIN dbo.Productos p ON p.id_producto=m.id_producto
      LEFT JOIN dbo.Usuarios u ON u.id_usuario=m.id_usuario
      LEFT JOIN dbo.TrazabilidadInventario t ON t.id_movimiento_almacen=m.id_movimiento_almacen
      WHERE (? = 0 OR m.id_almacen=?) AND (? = 0 OR m.id_producto=?)
      ORDER BY m.id_movimiento_almacen DESC
    `,[id,id,prod,prod]);
    res.json({success:true,movimientos:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al consultar movimientos'});}
}

async function crearAjuste(req,res){
  try{
    await asegurarEsquemaAlmacen();
    const idAlm=entero(req.body.id_almacen),idProd=entero(req.body.id_producto),cant=entero(req.body.cantidad),tipo=String(req.body.tipo_ajuste||'').toUpperCase(),motivo=texto(req.body.motivo,500);
    if(!idAlm||!idProd||!cant||cant<=0||!['ENTRADA','SALIDA'].includes(tipo)||!motivo)return res.status(400).json({success:false,mensaje:'Almacén, producto, tipo, cantidad y motivo son obligatorios'});
    const ok=await ejecutarConsulta(`SELECT 1 x FROM dbo.StockAlmacen s INNER JOIN dbo.Almacenes a ON a.id_almacen=s.id_almacen WHERE s.id_almacen=? AND s.id_producto=? AND a.estado=1`,[idAlm,idProd]);if(!ok.length)return res.status(404).json({success:false,mensaje:'Producto o almacén no encontrado'});
    const r=await ejecutarConsulta(`
      DECLARE @n INT=(SELECT ISNULL(MAX(id_ajuste),0)+1 FROM dbo.AjustesInventario);
      DECLARE @numero VARCHAR(30)=CONCAT('AJ-',YEAR(GETDATE()),'-',RIGHT('000000'+CAST(@n AS VARCHAR(10)),6));
      INSERT INTO dbo.AjustesInventario(numero_ajuste,id_almacen,id_producto,id_usuario_solicita,tipo_ajuste,cantidad,motivo,lote,serie,fecha_vencimiento)
      VALUES(@numero,?,?,?,?,?,?,?,?,?);
      SELECT SCOPE_IDENTITY() id_ajuste,@numero numero_ajuste;
    `,[idAlm,idProd,Number(req.usuario.id_usuario),tipo,cant,motivo,texto(req.body.lote,80),texto(req.body.serie,120),fechaValida(req.body.fecha_vencimiento)]);
    res.status(201).json({success:true,mensaje:'Ajuste solicitado; requiere aprobación',...r[0]});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al solicitar ajuste'});}
}

async function listarAjustes(req,res){
  try{
    await asegurarEsquemaAlmacen();
    const rows=await ejecutarConsulta(`
      SELECT j.*,a.nombre almacen,p.codigo,p.nombre producto,
        CONCAT(us.nombres,' ',us.apellidos) solicitado_por,
        CONCAT(ISNULL(ua.nombres,''),' ',ISNULL(ua.apellidos,'')) aprobado_por
      FROM dbo.AjustesInventario j
      INNER JOIN dbo.Almacenes a ON a.id_almacen=j.id_almacen
      INNER JOIN dbo.Productos p ON p.id_producto=j.id_producto
      INNER JOIN dbo.Usuarios us ON us.id_usuario=j.id_usuario_solicita
      LEFT JOIN dbo.Usuarios ua ON ua.id_usuario=j.id_usuario_aprueba
      ORDER BY j.id_ajuste DESC
    `);res.json({success:true,ajustes:rows});
  }catch(e){res.status(500).json({success:false,mensaje:'Error al listar ajustes'});}
}

async function resolverAjuste(req,res,aprobar){
  try{
    await asegurarEsquemaAlmacen(); const id=entero(req.params.id),uid=Number(req.usuario.id_usuario);
    const rows=await ejecutarConsulta(`SELECT * FROM dbo.AjustesInventario WHERE id_ajuste=?`,[id]); if(!rows.length)return res.status(404).json({success:false,mensaje:'Ajuste no encontrado'});
    const a=rows[0]; if(a.estado!=='SOLICITADO')return res.status(409).json({success:false,mensaje:'El ajuste ya fue resuelto'});
    let excepcional=0;if(aprobar&&Number(a.id_usuario_solicita)===uid){const otros=await contarAdministradoresAlternos(uid);if(otros>0)return res.status(409).json({success:false,mensaje:'Por segregación de funciones, otro administrador debe aprobar este ajuste'});excepcional=1;}
    if(!aprobar){await ejecutarConsulta(`UPDATE dbo.AjustesInventario SET estado='RECHAZADO',id_usuario_aprueba=?,fecha_resolucion=GETDATE() WHERE id_ajuste=?`,[uid,id]);return res.json({success:true,mensaje:'Ajuste rechazado'});}
    await ejecutarConsulta(`
      SET XACT_ABORT ON;
      BEGIN TRY
        BEGIN TRANSACTION;
        DECLARE @alm INT,@prod INT,@tipo VARCHAR(10),@cant INT,@lote VARCHAR(80),@serie VARCHAR(120),@vence DATE,@motivo NVARCHAR(500),@wh INT,@global INT,@delta INT,@mov INT;
        SELECT @alm=id_almacen,@prod=id_producto,@tipo=tipo_ajuste,@cant=cantidad,@lote=lote,@serie=serie,@vence=fecha_vencimiento,@motivo=motivo FROM dbo.AjustesInventario WITH(UPDLOCK) WHERE id_ajuste=? AND estado='SOLICITADO';
        SELECT @wh=stock FROM dbo.StockAlmacen WITH(UPDLOCK,ROWLOCK) WHERE id_almacen=@alm AND id_producto=@prod;
        SELECT @global=stock FROM dbo.Productos WITH(UPDLOCK,ROWLOCK) WHERE id_producto=@prod;
        SET @delta=CASE WHEN @tipo='ENTRADA' THEN @cant ELSE -@cant END;
        IF @wh+@delta<0 THROW 51001,'Stock insuficiente en el almacén para aprobar la salida',1;
        EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=1;
        UPDATE dbo.StockAlmacen SET stock=stock+@delta,fecha_actualizacion=GETDATE() WHERE id_almacen=@alm AND id_producto=@prod;
        UPDATE dbo.Productos SET stock=stock+@delta WHERE id_producto=@prod;
        EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0;
        INSERT INTO dbo.MovimientosAlmacen(id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo)
        VALUES(@alm,@prod,?,CONCAT('AJUSTE_',@tipo),@cant,@wh,@wh+@delta,'AJUSTE_INVENTARIO',?,CONCAT('AJ-',?),@motivo);
        SET @mov=SCOPE_IDENTITY();
        IF @lote IS NOT NULL OR @serie IS NOT NULL
          INSERT INTO dbo.TrazabilidadInventario(id_movimiento_almacen,lote,serie,fecha_vencimiento,cantidad) VALUES(@mov,@lote,@serie,@vence,@cant);
        INSERT INTO dbo.KardexInventario(id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,descripcion,fecha)
        VALUES(@prod,?,CONCAT('AJUSTE_',@tipo),@cant,@global,@global+@delta,'AJUSTE_INVENTARIO',?,@motivo,GETDATE());
        UPDATE dbo.AjustesInventario SET estado='APROBADO',id_usuario_aprueba=?,aprobacion_excepcional=?,fecha_resolucion=GETDATE() WHERE id_ajuste=?;
        COMMIT TRANSACTION;
      END TRY BEGIN CATCH
        IF @@TRANCOUNT>0 ROLLBACK;
        EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0;
        THROW;
      END CATCH;
    `,[id,uid,id,id,uid,id,uid,excepcional,id]);
    res.json({success:true,mensaje:excepcional?'Ajuste aprobado con aprobación excepcional registrada':'Ajuste aprobado y aplicado'});
  }catch(e){console.error(e);const msg=String(e.message||'');res.status(msg.includes('Stock insuficiente')?409:500).json({success:false,mensaje:msg.includes('Stock insuficiente')?msg:'Error al resolver ajuste'});}
}
const aprobarAjuste=(req,res)=>resolverAjuste(req,res,true), rechazarAjuste=(req,res)=>resolverAjuste(req,res,false);

async function crearTransferencia(req,res){
  try{
    await asegurarEsquemaAlmacen(); const origen=entero(req.body.id_almacen_origen),destino=entero(req.body.id_almacen_destino),items=Array.isArray(req.body.productos)?req.body.productos:[];
    if(!origen||!destino||origen===destino||!items.length)return res.status(400).json({success:false,mensaje:'Origen, destino distintos y productos son obligatorios'});
    const normal=[];const usados=new Set();for(const it of items){const p=entero(it.id_producto),q=entero(it.cantidad);if(!p||!q||q<=0||usados.has(p))return res.status(400).json({success:false,mensaje:'Productos de transferencia inválidos o duplicados'});usados.add(p);normal.push({p,q,lote:texto(it.lote,80),serie:texto(it.serie,120),vence:fechaValida(it.fecha_vencimiento)});}
    let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; DECLARE @n INT=(SELECT ISNULL(MAX(id_transferencia),0)+1 FROM dbo.TransferenciasAlmacen); DECLARE @num VARCHAR(30)=CONCAT('TR-',YEAR(GETDATE()),'-',RIGHT('000000'+CAST(@n AS VARCHAR(10)),6)); INSERT INTO dbo.TransferenciasAlmacen(numero_transferencia,id_almacen_origen,id_almacen_destino,id_usuario_solicita,documento_referencia,observaciones) VALUES(@num,?,?,?,?,?); DECLARE @id INT=SCOPE_IDENTITY();`;
    const params=[origen,destino,Number(req.usuario.id_usuario),texto(req.body.documento_referencia,80),texto(req.body.observaciones,1000)];
    for(const it of normal){sql+=` INSERT INTO dbo.TransferenciaAlmacenDetalle(id_transferencia,id_producto,cantidad,lote,serie,fecha_vencimiento) VALUES(@id,?,?,?,?,?);`;params.push(it.p,it.q,it.lote,it.serie,it.vence);}
    sql+=` COMMIT TRANSACTION; SELECT @id id_transferencia,@num numero_transferencia; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;`;
    const r=await ejecutarConsulta(sql,params);res.status(201).json({success:true,mensaje:'Transferencia solicitada; requiere aprobación',...r[0]});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al crear transferencia'});}
}

async function listarTransferencias(req,res){
  try{await asegurarEsquemaAlmacen();const rows=await ejecutarConsulta(`
    SELECT t.*,ao.nombre almacen_origen,ad.nombre almacen_destino,CONCAT(us.nombres,' ',us.apellidos) solicitado_por,CONCAT(ISNULL(ua.nombres,''),' ',ISNULL(ua.apellidos,'')) aprobado_por,
      (SELECT COUNT(*) FROM dbo.TransferenciaAlmacenDetalle d WHERE d.id_transferencia=t.id_transferencia) productos,
      (SELECT ISNULL(SUM(cantidad),0) FROM dbo.TransferenciaAlmacenDetalle d WHERE d.id_transferencia=t.id_transferencia) unidades
    FROM dbo.TransferenciasAlmacen t INNER JOIN dbo.Almacenes ao ON ao.id_almacen=t.id_almacen_origen INNER JOIN dbo.Almacenes ad ON ad.id_almacen=t.id_almacen_destino INNER JOIN dbo.Usuarios us ON us.id_usuario=t.id_usuario_solicita LEFT JOIN dbo.Usuarios ua ON ua.id_usuario=t.id_usuario_aprueba ORDER BY t.id_transferencia DESC`);res.json({success:true,transferencias:rows});}catch(e){res.status(500).json({success:false,mensaje:'Error al listar transferencias'});}
}

async function obtenerTransferencia(req,res){
  try{await asegurarEsquemaAlmacen();const id=entero(req.params.id);const cab=await ejecutarConsulta(`SELECT t.*,ao.nombre almacen_origen,ad.nombre almacen_destino FROM dbo.TransferenciasAlmacen t INNER JOIN dbo.Almacenes ao ON ao.id_almacen=t.id_almacen_origen INNER JOIN dbo.Almacenes ad ON ad.id_almacen=t.id_almacen_destino WHERE t.id_transferencia=?`,[id]);if(!cab.length)return res.status(404).json({success:false,mensaje:'Transferencia no encontrada'});const det=await ejecutarConsulta(`SELECT d.*,p.codigo,p.nombre producto FROM dbo.TransferenciaAlmacenDetalle d INNER JOIN dbo.Productos p ON p.id_producto=d.id_producto WHERE d.id_transferencia=?`,[id]);res.json({success:true,transferencia:{...cab[0],detalle:det}});}catch(e){res.status(500).json({success:false,mensaje:'Error al obtener transferencia'});}
}

async function aprobarTransferencia(req,res){
  try{await asegurarEsquemaAlmacen();const id=entero(req.params.id),uid=Number(req.usuario.id_usuario);const r=await ejecutarConsulta(`SELECT * FROM dbo.TransferenciasAlmacen WHERE id_transferencia=?`,[id]);if(!r.length)return res.status(404).json({success:false,mensaje:'Transferencia no encontrada'});if(r[0].estado!=='SOLICITADA')return res.status(409).json({success:false,mensaje:'Solo una transferencia SOLICITADA puede aprobarse'});let ex=0;if(Number(r[0].id_usuario_solicita)===uid){const otros=await contarAdministradoresAlternos(uid);if(otros>0)return res.status(409).json({success:false,mensaje:'Otro administrador debe aprobar esta transferencia'});ex=1;}await ejecutarConsulta(`UPDATE dbo.TransferenciasAlmacen SET estado='APROBADA',id_usuario_aprueba=?,aprobacion_excepcional=?,fecha_aprobacion=GETDATE() WHERE id_transferencia=?`,[uid,ex,id]);res.json({success:true,mensaje:ex?'Transferencia aprobada excepcionalmente':'Transferencia aprobada'});}catch(e){res.status(500).json({success:false,mensaje:'Error al aprobar transferencia'});}
}

async function aplicarTransferencia(req,res){
  try{
    await asegurarEsquemaAlmacen();const id=entero(req.params.id),uid=Number(req.usuario.id_usuario);const cab=await ejecutarConsulta(`SELECT * FROM dbo.TransferenciasAlmacen WHERE id_transferencia=?`,[id]);if(!cab.length)return res.status(404).json({success:false,mensaje:'Transferencia no encontrada'});if(cab[0].estado!=='APROBADA')return res.status(409).json({success:false,mensaje:'La transferencia debe estar APROBADA'});
    const det=await ejecutarConsulta(`SELECT * FROM dbo.TransferenciaAlmacenDetalle WHERE id_transferencia=?`,[id]);
    const origen=Number(cab[0].id_almacen_origen),destino=Number(cab[0].id_almacen_destino);let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION;`;
    const p=[];let n=0;
    for(const d of det){n++;sql+=`
      IF NOT EXISTS(SELECT 1 FROM dbo.StockAlmacen WITH(UPDLOCK,HOLDLOCK) WHERE id_almacen=? AND id_producto=? AND stock>=?) THROW 51002,'Stock insuficiente para transferencia',1;
      IF NOT EXISTS(SELECT 1 FROM dbo.StockAlmacen WHERE id_almacen=? AND id_producto=?) INSERT INTO dbo.StockAlmacen(id_almacen,id_producto,stock) VALUES(?,?,0);
      DECLARE @so${n} INT=(SELECT stock FROM dbo.StockAlmacen WHERE id_almacen=? AND id_producto=?); DECLARE @sd${n} INT=(SELECT stock FROM dbo.StockAlmacen WHERE id_almacen=? AND id_producto=?);
      UPDATE dbo.StockAlmacen SET stock=stock-?,fecha_actualizacion=GETDATE() WHERE id_almacen=? AND id_producto=?;
      UPDATE dbo.StockAlmacen SET stock=stock+?,fecha_actualizacion=GETDATE() WHERE id_almacen=? AND id_producto=?;
      INSERT INTO dbo.MovimientosAlmacen(id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo) VALUES(?, ?, ?, 'TRANSFERENCIA_SALIDA', ?, @so${n}, @so${n}-?, 'TRANSFERENCIA', ?, ?, 'Transferencia entre almacenes'); DECLARE @mo${n} INT=SCOPE_IDENTITY();
      INSERT INTO dbo.MovimientosAlmacen(id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo) VALUES(?, ?, ?, 'TRANSFERENCIA_ENTRADA', ?, @sd${n}, @sd${n}+?, 'TRANSFERENCIA', ?, ?, 'Transferencia entre almacenes'); DECLARE @md${n} INT=SCOPE_IDENTITY();
      IF ? IS NOT NULL OR ? IS NOT NULL BEGIN INSERT INTO dbo.TrazabilidadInventario(id_movimiento_almacen,lote,serie,fecha_vencimiento,cantidad) VALUES(@mo${n},?,?,?,?); INSERT INTO dbo.TrazabilidadInventario(id_movimiento_almacen,lote,serie,fecha_vencimiento,cantidad) VALUES(@md${n},?,?,?,?); END;`;
      const q=Number(d.cantidad),l=d.lote||null,s=d.serie||null,v=d.fecha_vencimiento||null,doc=cab[0].documento_referencia||cab[0].numero_transferencia;
      p.push(origen,d.id_producto,q,destino,d.id_producto,destino,d.id_producto,origen,d.id_producto,destino,d.id_producto,q,origen,d.id_producto,q,destino,d.id_producto,origen,d.id_producto,uid,q,q,id,doc,destino,d.id_producto,uid,q,q,id,doc,l,s,l,s,v,q,l,s,v,q);
    }
    sql+=` UPDATE dbo.TransferenciasAlmacen SET estado='APLICADA',fecha_aplicacion=GETDATE() WHERE id_transferencia=?; COMMIT TRANSACTION; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;`;p.push(id);
    await ejecutarConsulta(sql,p);res.json({success:true,mensaje:'Transferencia aplicada sin modificar el stock total consolidado'});
  }catch(e){console.error(e);const msg=String(e.message||'');res.status(msg.includes('Stock insuficiente')?409:500).json({success:false,mensaje:msg.includes('Stock insuficiente')?msg:'Error al aplicar transferencia'});}
}

async function crearInventarioFisico(req,res){
  try{await asegurarEsquemaAlmacen();const alm=entero(req.body.id_almacen);if(!alm)return res.status(400).json({success:false,mensaje:'Almacén obligatorio'});const a=await ejecutarConsulta(`SELECT 1 x FROM dbo.Almacenes WHERE id_almacen=? AND estado=1`,[alm]);if(!a.length)return res.status(404).json({success:false,mensaje:'Almacén no encontrado'});const r=await ejecutarConsulta(`
    SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; DECLARE @n INT=(SELECT ISNULL(MAX(id_inventario),0)+1 FROM dbo.InventariosFisicos); DECLARE @num VARCHAR(30)=CONCAT('INV-',YEAR(GETDATE()),'-',RIGHT('000000'+CAST(@n AS VARCHAR(10)),6)); INSERT INTO dbo.InventariosFisicos(numero_inventario,id_almacen,id_usuario_crea,descripcion) VALUES(@num,?,?,?); DECLARE @id INT=SCOPE_IDENTITY(); INSERT INTO dbo.InventarioFisicoDetalle(id_inventario,id_producto,stock_sistema) SELECT @id,p.id_producto,ISNULL(s.stock,0) FROM dbo.Productos p LEFT JOIN dbo.StockAlmacen s ON s.id_producto=p.id_producto AND s.id_almacen=? WHERE p.estado=1; COMMIT TRANSACTION; SELECT @id id_inventario,@num numero_inventario; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;`,[alm,Number(req.usuario.id_usuario),texto(req.body.descripcion,500),alm]);res.status(201).json({success:true,mensaje:'Inventario físico iniciado con fotografía del stock del sistema',...r[0]});}catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al iniciar inventario físico'});}
}

async function listarInventariosFisicos(req,res){
  try{await asegurarEsquemaAlmacen();const rows=await ejecutarConsulta(`SELECT i.*,a.nombre almacen,CONCAT(u.nombres,' ',u.apellidos) creado_por,(SELECT COUNT(*) FROM dbo.InventarioFisicoDetalle d WHERE d.id_inventario=i.id_inventario) productos,(SELECT COUNT(*) FROM dbo.InventarioFisicoDetalle d WHERE d.id_inventario=i.id_inventario AND d.stock_contado IS NOT NULL) contados FROM dbo.InventariosFisicos i INNER JOIN dbo.Almacenes a ON a.id_almacen=i.id_almacen INNER JOIN dbo.Usuarios u ON u.id_usuario=i.id_usuario_crea ORDER BY i.id_inventario DESC`);res.json({success:true,inventarios:rows});}catch(e){res.status(500).json({success:false,mensaje:'Error al listar inventarios físicos'});}
}

async function obtenerInventarioFisico(req,res){
  try{await asegurarEsquemaAlmacen();const id=entero(req.params.id);const cab=await ejecutarConsulta(`SELECT i.*,a.nombre almacen FROM dbo.InventariosFisicos i INNER JOIN dbo.Almacenes a ON a.id_almacen=i.id_almacen WHERE i.id_inventario=?`,[id]);if(!cab.length)return res.status(404).json({success:false,mensaje:'Inventario no encontrado'});const det=await ejecutarConsulta(`SELECT d.*,p.codigo,p.nombre producto,c.nombre categoria FROM dbo.InventarioFisicoDetalle d INNER JOIN dbo.Productos p ON p.id_producto=d.id_producto LEFT JOIN dbo.Categorias c ON c.id_categoria=p.id_categoria WHERE d.id_inventario=? ORDER BY p.nombre`,[id]);res.json({success:true,inventario:{...cab[0],detalle:det}});}catch(e){res.status(500).json({success:false,mensaje:'Error al obtener inventario'});}
}

async function guardarConteo(req,res){
  try{await asegurarEsquemaAlmacen();const id=entero(req.params.id),items=Array.isArray(req.body.detalles)?req.body.detalles:[];const cab=await ejecutarConsulta(`SELECT estado FROM dbo.InventariosFisicos WHERE id_inventario=?`,[id]);if(!cab.length)return res.status(404).json({success:false,mensaje:'Inventario no encontrado'});if(cab[0].estado!=='EN_CONTEO')return res.status(409).json({success:false,mensaje:'El inventario ya no está en conteo'});if(!items.length)return res.status(400).json({success:false,mensaje:'No hay conteos para guardar'});for(const x of items){const did=entero(x.id_detalle_inventario),cnt=entero(x.stock_contado);if(!did||cnt===null||cnt<0)return res.status(400).json({success:false,mensaje:'Conteo inválido'});await ejecutarConsulta(`UPDATE dbo.InventarioFisicoDetalle SET stock_contado=?,observacion=?,lote=?,serie=?,fecha_vencimiento=? WHERE id_detalle_inventario=? AND id_inventario=?`,[cnt,texto(x.observacion,500),texto(x.lote,80),texto(x.serie,120),fechaValida(x.fecha_vencimiento),did,id]);}res.json({success:true,mensaje:'Conteo guardado'});}catch(e){res.status(500).json({success:false,mensaje:'Error al guardar conteo'});}
}

async function cerrarInventarioFisico(req,res){
  try{await asegurarEsquemaAlmacen();const id=entero(req.params.id);const faltan=await ejecutarConsulta(`SELECT COUNT(*) cantidad FROM dbo.InventarioFisicoDetalle WHERE id_inventario=? AND stock_contado IS NULL`,[id]);if(Number(faltan[0]?.cantidad||0)>0)return res.status(409).json({success:false,mensaje:'Todos los productos deben ser contados antes de cerrar'});const r=await ejecutarConsulta(`UPDATE dbo.InventariosFisicos SET estado='PENDIENTE_APROBACION',fecha_cierre=GETDATE() WHERE id_inventario=? AND estado='EN_CONTEO'; SELECT @@ROWCOUNT afectados;`,[id]);if(!Number(r[0]?.afectados||0))return res.status(409).json({success:false,mensaje:'Inventario no disponible para cierre'});res.json({success:true,mensaje:'Conteo cerrado; queda pendiente de aprobación'});}catch(e){res.status(500).json({success:false,mensaje:'Error al cerrar inventario'});}
}

async function aprobarInventarioFisico(req,res){
  try{
    await asegurarEsquemaAlmacen();const id=entero(req.params.id),uid=Number(req.usuario.id_usuario);const cab=await ejecutarConsulta(`SELECT * FROM dbo.InventariosFisicos WHERE id_inventario=?`,[id]);if(!cab.length)return res.status(404).json({success:false,mensaje:'Inventario no encontrado'});if(cab[0].estado!=='PENDIENTE_APROBACION')return res.status(409).json({success:false,mensaje:'El inventario debe estar pendiente de aprobación'});let ex=0;if(Number(cab[0].id_usuario_crea)===uid){const otros=await contarAdministradoresAlternos(uid);if(otros>0)return res.status(409).json({success:false,mensaje:'Otro administrador debe aprobar el inventario físico'});ex=1;}
    const det=await ejecutarConsulta(`SELECT * FROM dbo.InventarioFisicoDetalle WHERE id_inventario=? AND stock_contado<>stock_sistema`,[id]);let sql=`SET XACT_ABORT ON; BEGIN TRY BEGIN TRANSACTION; EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=1;`;const p=[];let n=0;
    for(const d of det){n++;const delta=Number(d.stock_contado)-Number(d.stock_sistema),cant=Math.abs(delta);sql+=`
      DECLARE @g${n} INT=(SELECT stock FROM dbo.Productos WITH(UPDLOCK,ROWLOCK) WHERE id_producto=?);
      UPDATE dbo.StockAlmacen SET stock=?,fecha_actualizacion=GETDATE() WHERE id_almacen=? AND id_producto=?;
      UPDATE dbo.Productos SET stock=stock+? WHERE id_producto=?;
      INSERT INTO dbo.MovimientosAlmacen(id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo) VALUES(?, ?, ?, 'INVENTARIO_FISICO', ?, ?, ?, 'INVENTARIO_FISICO', ?, ?, ?); DECLARE @m${n} INT=SCOPE_IDENTITY();
      IF ? IS NOT NULL OR ? IS NOT NULL INSERT INTO dbo.TrazabilidadInventario(id_movimiento_almacen,lote,serie,fecha_vencimiento,cantidad) VALUES(@m${n},?,?,?,?);
      INSERT INTO dbo.KardexInventario(id_producto,id_usuario,tipo_movimiento,cantidad,stock_anterior,stock_nuevo,referencia_tipo,referencia_id,descripcion,fecha) VALUES(?,?,'INVENTARIO_FISICO',?,@g${n},@g${n}+?,'INVENTARIO_FISICO',?,?,GETDATE());`;
      const doc=cab[0].numero_inventario,obs=d.observacion||'Regularización por inventario físico',lot=d.lote||null,ser=d.serie||null,ven=d.fecha_vencimiento||null;
      p.push(d.id_producto,d.stock_contado,cab[0].id_almacen,d.id_producto,delta,d.id_producto,cab[0].id_almacen,d.id_producto,uid,cant,d.stock_sistema,d.stock_contado,id,doc,obs,lot,ser,lot,ser,ven,cant,d.id_producto,uid,cant,delta,id,obs);
    }
    sql+=` EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0; UPDATE dbo.InventariosFisicos SET estado='APROBADO',id_usuario_aprueba=?,aprobacion_excepcional=?,fecha_aprobacion=GETDATE() WHERE id_inventario=?; COMMIT TRANSACTION; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; EXEC sys.sp_set_session_context @key=N'DMV_SKIP_ALMACEN_SYNC',@value=0; THROW; END CATCH;`;p.push(uid,ex,id);await ejecutarConsulta(sql,p);res.json({success:true,mensaje:det.length?`Inventario aprobado; ${det.length} diferencia(s) regularizada(s)`:'Inventario aprobado sin diferencias'});
  }catch(e){console.error(e);res.status(500).json({success:false,mensaje:'Error al aprobar inventario físico'});}
}

module.exports={resumen,listarAlmacenes,crearAlmacen,actualizarAlmacen,listarExistencias,listarMovimientos,crearAjuste,listarAjustes,aprobarAjuste,rechazarAjuste,crearTransferencia,listarTransferencias,obtenerTransferencia,aprobarTransferencia,aplicarTransferencia,crearInventarioFisico,listarInventariosFisicos,obtenerInventarioFisico,guardarConteo,cerrarInventarioFisico,aprobarInventarioFisico};
