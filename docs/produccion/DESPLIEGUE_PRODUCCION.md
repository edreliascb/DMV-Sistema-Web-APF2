# Procedimiento de Despliegue — DMV

## 1. Requisitos del servidor
- Windows Server o Windows 10/11 para entorno controlado.
- Node.js LTS.
- Microsoft SQL Server.
- ODBC Driver 18 for SQL Server.
- Acceso HTTPS mediante reverse proxy en producción.

## 2. Preparación
1. Copiar el código fuente sin `node_modules` ni `.env`.
2. Ejecutar `npm ci`.
3. Crear `.env` a partir de `.env.example`.
4. Configurar DB_SERVER, DB_DATABASE, JWT_SECRET, CORS_ORIGINS y PORT.
5. Mantener `NODE_ENV=development` mientras se valida.
6. Crear/restaurar la base de datos.
7. Ejecutar las migraciones requeridas.
8. Ejecutar `npm test`.
9. Ejecutar `npm run validar`.
10. Ejecutar `npm run evidencia:despliegue`.
11. Ejecutar `npm run produccion:verificar`.

## 3. Paso a producción
Solo si:
- No existen errores en `produccion:verificar`.
- Las pruebas estructurales están aprobadas.
- La validación funcional está aprobada.
- Existe backup reciente de SQL Server.
- Se dispone de plan de reversión.
- Las credenciales externas han sido verificadas.

Cambiar:
`NODE_ENV=production`

y reiniciar la aplicación.

## 4. Reversión
Ante una falla crítica:
1. Detener la aplicación.
2. Restaurar la versión anterior del código.
3. Restaurar el backup de BD si la migración modificó datos/estructura.
4. Reiniciar.
5. Validar Health, Login y módulos críticos.
6. Registrar el incidente y el cambio revertido.

## 5. Evidencias mínimas
- Resultado de `npm test`.
- Resultado de `npm run validar`.
- Evidencia HTML/JSON de despliegue.
- Capturas de Health, Login, Cotizaciones, Ventas, Caja, Solicitudes, Cambios, Capacidad y Auditoría.
