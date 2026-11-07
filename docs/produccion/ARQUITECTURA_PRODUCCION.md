# Arquitectura de Producción — DMV Suministros e Ingeniería

## 1. Objetivo
Definir la arquitectura de producción de la versión final del sistema web DMV, separando claramente desarrollo, pruebas y producción.

## 2. Componentes
- Cliente web: navegador moderno.
- Frontend: HTML, CSS y JavaScript servidos por Express.
- Backend: Node.js + Express.
- Base de datos: Microsoft SQL Server.
- Seguridad: JWT, bcrypt, Helmet, CORS restringido, rate limiting y control de roles.
- Integraciones externas: SUNAT CPE/GRE y Meta WhatsApp Business Cloud API.
- Evidencias: carpeta `evidencias/` con validaciones funcionales y despliegue.
- Auditoría: módulo de bitácora y trazabilidad de operaciones.

## 3. Flujo de producción
Usuario -> HTTPS/Reverse Proxy -> Aplicación Node.js -> SQL Server
                                      |-> SUNAT
                                      |-> WhatsApp Business
                                      |-> Archivos PDF/Excel/evidencias

## 4. Ambientes
### Desarrollo
- `NODE_ENV=development`
- Credenciales de prueba o vacías.
- No se deben emitir comprobantes ni mensajes reales.

### Producción
- `NODE_ENV=production`
- HTTPS obligatorio.
- Secretos fuera del código fuente.
- Base de datos protegida y respaldada.
- Integraciones externas habilitadas solo con credenciales reales.
- Logs y auditoría activos.

## 5. Dependencias críticas
- SQL Server disponible.
- Variables de entorno correctamente configuradas.
- Certificado digital y credenciales SUNAT válidas para emisión real.
- Phone Number ID y Access Token válidos para WhatsApp real.

## 6. Disponibilidad y recuperación
- Backup periódico de SQL Server.
- Backup previo a migraciones.
- Procedimiento de reversión de cambios.
- Registro de incidentes y eventos.
- Pruebas de restauración del backup antes de cambios críticos.
