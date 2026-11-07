# Configuración SOLO WhatsApp Business

Este paquete no modifica SUNAT.

## Necesitas obtener de Meta
- Versión Graph API que muestra tu aplicación.
- Phone Number ID.
- WhatsApp Business Account (WABA) ID.
- Access Token.
- App Secret.
- Un Verify Token que tú mismo defines para el webhook.
- Nombres de templates aprobados, si ya los tienes.

## Orden
1. `CONFIGURAR_SOLO_WHATSAPP.cmd`
2. `PROBAR_SOLO_WHATSAPP.cmd`
3. Publicar `https://TU-DOMINIO/api/whatsapp/webhook`
4. Configurar el webhook en Meta.
5. `PROBAR_WHATSAPP_REAL_V2.cmd`

No compartas tokens, App Secret ni `.env`.
