'use strict';
const medios=new Set(['EFECTIVO','YAPE','PLIN','TRANSFERENCIA','TARJETA']);
const entero=x=>Number.isSafeInteger(Number(x))&&Number(x)>0&&Number(x)<=2147483647;
function centavos(x){if((typeof x!=='number'&&typeof x!=='string')||!/^\d{1,10}(?:\.\d{1,2})?$/.test(String(x)))return null;const n=Math.round(Number(x)*100);return Number.isSafeInteger(n)&&n<=999999999999?n:null;}
function prepararPago(tipo,id,usuario,body,metodo){
  if(!['VENTA','COMPRA'].includes(tipo)||!entero(id)||!entero(usuario)||!body||!medios.has(metodo)||!body.metodo_pago)return null;
  const monto=centavos(body.monto),esperado=centavos(body.saldo_esperado);
  if(monto===null||esperado===null||monto<=0||monto>esperado)return null;
  const venta=tipo==='VENTA',tabla=venta?'Ventas':'Compras',pk=venta?'id_venta':'id_compra',pagos=venta?'PagosVentas':'PagosProveedores';
  const sql=`SET NOCOUNT ON; SET XACT_ABORT ON;
  DECLARE @id INT=?, @usuario INT=?, @monto DECIMAL(12,2)=?, @esperado DECIMAL(12,2)=?, @metodo VARCHAR(30)=?, @obs VARCHAR(300)=?;
  DECLARE @total DECIMAL(12,2),@pagado DECIMAL(12,2),@saldo DECIMAL(12,2),@caja INT,@disponible DECIMAL(19,2),@nuevo DECIMAL(12,2),@nuevoPagado DECIMAL(12,2),@estado VARCHAR(20),@vence DATE,@pago INT,@estadoOp VARCHAR(30),@metodoOp VARCHAR(30);
  BEGIN TRY BEGIN TRANSACTION;
  SELECT @total=total,@pagado=total_pagado,@saldo=saldo_pendiente,@vence=fecha_vencimiento,@estadoOp=estado,@metodoOp=metodo_pago FROM ${tabla} WITH(UPDLOCK,HOLDLOCK) WHERE ${pk}=@id;
  IF @@ROWCOUNT<>1 THROW 53101,'Operacion no encontrada',1;
  IF @estadoOp IS NULL OR @estadoOp<>'${venta?'COMPLETADA':'REGISTRADA'}' OR @metodoOp IS NULL OR @metodoOp<>'CREDITO' OR @total IS NULL OR @pagado IS NULL OR @saldo IS NULL OR @saldo<>@esperado OR @saldo<@monto OR @monto<=0 OR @pagado<0 OR @total<>@pagado+@saldo THROW 53102,'Saldo cambio o inconsistente',1;
  SELECT TOP 1 @caja=id_caja,@disponible=saldo_inicial FROM Caja WITH(UPDLOCK,HOLDLOCK) WHERE estado='ABIERTA' ORDER BY id_caja DESC;
  IF @caja IS NULL OR @disponible IS NULL THROW 53103,'Caja no disponible',1;
  SELECT @disponible=@disponible+ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto WHEN tipo_movimiento='EGRESO' THEN -monto ELSE 0 END),0) FROM MovimientosCaja WITH(UPDLOCK,HOLDLOCK) WHERE id_caja=@caja;
  ${venta?'':"IF @disponible<@monto THROW 53103,'Saldo de caja insuficiente',1;"}
  SET @nuevo=@saldo-@monto; SET @nuevoPagado=@pagado+@monto;
  SET @estado=CASE WHEN @nuevo=0 THEN 'PAGADO' WHEN @nuevoPagado>0 THEN 'PARCIAL' WHEN @vence<CAST(GETDATE() AS DATE) THEN 'VENCIDO' ELSE 'PENDIENTE' END;
  INSERT INTO ${pagos}(${pk},id_caja,id_usuario,metodo_pago,monto,observacion,fecha) VALUES(@id,@caja,@usuario,@metodo,@monto,@obs,GETDATE()); SET @pago=CONVERT(INT,SCOPE_IDENTITY());
  INSERT INTO MovimientosCaja(id_caja,id_usuario,tipo_movimiento,concepto,monto,fecha,metodo_pago,referencia_tipo,referencia_id) VALUES(@caja,@usuario,'${venta?'INGRESO':'EGRESO'}',CONCAT('${venta?'ABONO VENTA #':'PAGO COMPRA #'}',@id,' - ',@metodo),@monto,GETDATE(),@metodo,'${venta?'VENTA_CREDITO':'COMPRA_CREDITO'}',@id);
  UPDATE ${tabla} SET total_pagado=@nuevoPagado,saldo_pendiente=@nuevo,estado_pago=@estado WHERE ${pk}=@id;
  UPDATE Caja SET saldo_final=@disponible${venta?'+':'-'}@monto WHERE id_caja=@caja;
  COMMIT TRANSACTION; SELECT @pago id_pago,@monto monto,@metodo metodo_pago,@nuevoPagado total_pagado,@nuevo saldo_pendiente,@estado estado_pago;
  END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;`;
  return {sql,params:[Number(id),Number(usuario),monto/100,esperado/100,metodo,String(body.observacion||'').trim().slice(0,300)||null]};
}
const ventasSql=`SELECT TOP (50) v.id_venta,v.id_cotizacion,v.id_servicio,v.origen,v.estado,v.total,v.total_pagado,v.saldo_pendiente,
  d.unidades,k.kardex,m.caja, c.comprobante
  FROM Ventas v
  OUTER APPLY(SELECT ISNULL(SUM(CONVERT(BIGINT,cantidad)),0) unidades FROM DetalleVenta WHERE id_venta=v.id_venta)d
  OUTER APPLY(SELECT ISNULL(SUM(CONVERT(BIGINT,cantidad)),0) kardex FROM KardexInventario WHERE (v.id_servicio IS NULL AND referencia_tipo='VENTA' AND referencia_id=v.id_venta AND tipo_movimiento='SALIDA_VENTA') OR (v.id_servicio IS NOT NULL AND referencia_tipo='SERVICIO' AND referencia_id=v.id_servicio AND tipo_movimiento='SALIDA_SERVICIO'))k
  OUTER APPLY(SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto WHEN tipo_movimiento='EGRESO' THEN -monto ELSE 0 END),0) caja FROM MovimientosCaja WHERE referencia_id=v.id_venta AND referencia_tipo IN('VENTA','VENTA_CREDITO'))m
  OUTER APPLY(SELECT TOP 1 CONCAT(serie,'-',correlativo,' / ',estado_sunat,' / ',modo_envio) comprobante FROM ComprobantesElectronicos WHERE id_venta=v.id_venta ORDER BY id_comprobante DESC)c
  ORDER BY v.id_venta DESC;`;
const comprasSql=`SELECT TOP (50) c.id_compra,c.id_recepcion_compra,c.estado,c.total,c.total_pagado,c.saldo_pendiente,d.unidades,k.kardex,m.caja
  FROM Compras c
  OUTER APPLY(SELECT ISNULL(SUM(CONVERT(BIGINT,cantidad)),0) unidades FROM DetalleCompra WHERE id_compra=c.id_compra)d
  OUTER APPLY(SELECT ISNULL(SUM(CONVERT(BIGINT,cantidad)),0) kardex FROM KardexInventario WHERE (c.id_recepcion_compra IS NULL AND referencia_tipo='COMPRA' AND referencia_id=c.id_compra AND tipo_movimiento='ENTRADA_COMPRA') OR (c.id_recepcion_compra IS NOT NULL AND referencia_tipo='RECEPCION_COMPRA' AND referencia_id=c.id_recepcion_compra AND tipo_movimiento='ENTRADA_RECEPCION'))k
  OUTER APPLY(SELECT ISNULL(SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto WHEN tipo_movimiento='INGRESO' THEN -monto ELSE 0 END),0) caja FROM MovimientosCaja WHERE referencia_id=c.id_compra AND referencia_tipo IN('COMPRA','COMPRA_CREDITO'))m
  ORDER BY c.id_compra DESC;`;
function control(row,tipo){
 if(row.estado!==(tipo==='VENTA'?'COMPLETADA':'REGISTRADA'))return 'Revisar estado';
 const [total,pagado,saldo,caja]=['total','total_pagado','saldo_pendiente','caja'].map(k=>centavos(row[k]));
 const avisos=[];
 if([total,pagado,saldo].includes(null)||total!==pagado+saldo)avisos.push('Saldos');
 if(Number(row.unidades)!==Number(row.kardex))avisos.push('Kardex');
 if(caja===null||pagado===null||caja!==pagado)avisos.push('Caja');
 return avisos.length?'Revisar: '+avisos.join(', '):'Totales coinciden';
}
async function trazabilidad(consulta){const ventas=await consulta(ventasSql),compras=await consulta(comprasSql);return {success:true,ventas:ventas.map(x=>({...x,control:control(x,'VENTA')})),compras:compras.map(x=>({...x,control:control(x,'COMPRA')}))};}
module.exports={centavos,prepararPago,control,trazabilidad};
