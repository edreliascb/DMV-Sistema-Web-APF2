USE DMV_APF2_DB;
GO

-- La migración oficial del proyecto se ejecuta con `npm run migrar`.
-- Este archivo deja documentado el alcance del Paso 24.
-- Tablas creadas/verificadas por backend/services/abastecimiento.service.js:
--   OrdenesCompra
--   OrdenCompraDetalle
--   RecepcionesCompra
--   RecepcionCompraDetalle
--   EvaluacionesProveedor
-- Columnas agregadas a Compras:
--   id_orden_compra
--   id_recepcion_compra
--   stock_aplicado

PRINT 'Ejecute npm run migrar para aplicar la migración idempotente del Paso 24.';
GO
