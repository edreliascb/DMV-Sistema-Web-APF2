# SUNAT - Resumen Diario de Boletas

Implementación para SEE - Sistemas del Contribuyente.

## Flujo implementado

- FACTURA: XML UBL 2.1 -> firma digital -> ZIP -> sendBill -> CDR.
- BOLETA: emisión local -> estado PENDIENTE_RESUMEN -> Resumen Diario UBL 2.0 -> firma digital -> ZIP -> sendSummary -> ticket -> getStatus -> CDR.

## Estados del ticket SUNAT

- 98: En proceso.
- 0: Procesado. Se analiza el CDR para determinar aceptación o rechazo.
- 99: Proceso con errores.

## Resumen Diario

Cada resumen contiene boletas de una misma fecha de emisión. Para nuevas boletas se usa ConditionCode 1 (Adicionar).

El sistema registra:
- identificador RC-YYYYMMDD-N;
- XML generado y XML firmado;
- hash SHA-256;
- ticket SUNAT;
- statusCode;
- CDR en XML/ZIP;
- intentos de envío y consulta;
- fechas de envío/consulta;
- mensajes de respuesta.

## Reintentos

Los reintentos automáticos del cliente SOAP se aplican únicamente a errores transitorios de conexión o HTTP 5xx. No se reintentan rechazos tributarios o SOAP Fault de negocio.

Variables opcionales:

SUNAT_RETRY_MAX=3
SUNAT_RETRY_BASE_MS=1000

## Producción

Antes de utilizar PRODUCCION deben configurarse en el .env local de DMV el RUC, datos del emisor, usuario SOL, Clave SOL y certificado digital vigente. No incluir secretos en repositorios ni ZIP de entrega.

Fuentes oficiales consultadas:
- SUNAT CPE - Boleta de Venta Electrónica.
- SUNAT SEE Sistemas del Contribuyente - Manual del programador.
- SUNAT - Guía de Resumen Diario de Boletas de Venta y Notas Electrónicas UBL 2.0.
