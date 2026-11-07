# Sprint 6 — Review y Retrospectiva

## Review
Durante el Sprint 6 se consolidó la versión final del sistema DMV incorporando:
- Solicitudes TI.
- Gestión y control de cambios.
- Capacidad y rendimiento.
- Finanzas.
- Almacenes.
- Integraciones SUNAT/GRE.
- WhatsApp Business.
- Dashboard y auditoría.
- Evidencias automatizadas de validación y despliegue.

## Resultado
La validación funcional automatizada registra 54 pruebas aprobadas, 0 fallidas y 0 omitidas.

## Retrospectiva
### Lo que funcionó
- Arquitectura modular.
- Pruebas automatizadas.
- Control de roles.
- Transacciones en procesos críticos.
- Auditoría.
- Validación previa a producción.

### Dificultades
- Crecimiento del alcance.
- Integraciones externas dependientes de credenciales.
- Necesidad de separar pruebas/simulación de producción.
- Limpieza de scripts experimentales.

### Aprendizajes
- No mezclar pruebas con rutas productivas.
- Realizar backup antes de cambios estructurales.
- Usar transacciones para operaciones múltiples.
- Mantener secretos fuera del código.
- Verificar funcionalidad después de cada fase.

### Mejoras siguientes
- Despliegue en servidor productivo real.
- HTTPS.
- Monitoreo continuo.
- Política de backup.
- Pruebas de restauración.
