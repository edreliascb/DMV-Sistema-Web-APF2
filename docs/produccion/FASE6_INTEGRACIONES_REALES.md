# FASE 6 — Integraciones reales SUNAT + WhatsApp

## Objetivo
Activar y validar las integraciones reales sin exponer secretos ni emitir documentos por accidente.

## Orden recomendado

### SUNAT CPE
1. Comenzar con `SUNAT_MODE=BETA`.
2. El configurador usa:
   - usuario SOL: `MODDATOS`
   - clave: `MODDATOS`
   según el servicio BETA de SUNAT.
3. Copiar el certificado `.p12/.pfx` a `certs/`.
4. Ejecutar el verificador seguro.
5. Solo después de validar XML y flujo, cambiar a PRODUCCION con credenciales SOL reales.

### GRE
Para la API REST nueva:
- Crear Credenciales de API SUNAT en SOL.
- Obtener `client_id` y `client_secret`.
- Usar usuario y clave SOL.
- Mantener `GRE_MODE=VALIDACION_LOCAL` hasta que las credenciales estén listas.
- El verificador prueba OAuth pero NO envía una guía.

### WhatsApp
Se requiere:
- Meta Business Portfolio.
- Meta App con WhatsApp.
- WhatsApp Business Account (WABA).
- Número registrado.
- Phone Number ID.
- System User Access Token.
- App Secret.
- Verify Token propio.
- Templates aprobados.

El webhook del proyecto es:
`/api/whatsapp/webhook`

En producción debe quedar expuesto por HTTPS, por ejemplo:
`https://tu-dominio.com/api/whatsapp/webhook`

## Scripts

1. Configurar secretos localmente:
`CONFIGURAR_INTEGRACIONES_REALES.cmd`

2. Probar sin enviar nada:
`PROBAR_INTEGRACIONES_REALES.cmd`

3. Enviar un WhatsApp REAL con template aprobado:
`PROBAR_WHATSAPP_REAL.cmd`

No compartas `.env`, tokens, Clave SOL, client_secret ni password del certificado.
