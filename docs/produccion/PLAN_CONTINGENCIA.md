# Plan de Contingencia Operativa

## Escenarios
### Caída de la aplicación
- Verificar proceso Node.js.
- Revisar logs.
- Reiniciar servicio.
- Si persiste, revertir a versión anterior.

### Caída de SQL Server
- Suspender operaciones de escritura.
- Verificar servicio SQL Server.
- Restaurar backup si existe corrupción.
- Validar integridad antes de reabrir operaciones.

### Falla SUNAT
- No perder comprobantes pendientes.
- Mantener estado pendiente/reintento.
- No duplicar envíos.
- Registrar ticket/respuesta cuando el servicio vuelva.

### Falla WhatsApp
- Mantener el registro de la operación comercial.
- No bloquear una venta/cotización por falla de mensajería.
- Reintentar el envío posteriormente.

### Pérdida de credenciales
- Revocar/rotar token o secreto.
- Actualizar `.env`.
- Reiniciar servicio.
- Registrar el cambio.

## Recuperación
- RPO: condicionado a la frecuencia de backup.
- RTO: debe definirse contractualmente para el entorno real.
- Realizar pruebas periódicas de restauración.
