require('dotenv').config();

const {
    obtenerConfiguracionGRE,
    validarConfiguracionGRE
} = require('../services/gre-sunat.service');

console.log('');
console.log('==============================================');
console.log(' DMV - VERIFICACIÓN GRE SUNAT REAL');
console.log('==============================================');
console.log('');

try {
    const config = obtenerConfiguracionGRE();
    const validacion = validarConfiguracionGRE({
        produccion: config.modo === 'PRODUCCION'
    });

    console.log(`Modo                 : ${config.modo}`);
    console.log(`RUC                  : ${config.ruc || '(sin configurar)'}`);
    console.log(`Razón social         : ${config.razon_social || '(sin configurar)'}`);
    console.log(`Ubigeo               : ${config.ubigeo || '(sin configurar)'}`);
    console.log(`Serie GRE Remitente  : ${config.serie_remitente}`);
    console.log(`API REST             : ${config.api_base}`);
    console.log(`Client ID            : ${config.client_id_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
    console.log(`Client Secret        : ${config.client_secret_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
    console.log(`Usuario SOL          : ${config.sol_usuario_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
    console.log(`Clave SOL            : ${config.sol_clave_configurada ? 'CONFIGURADA' : 'NO CONFIGURADA'}`);
    console.log(`Certificado          : ${config.certificado_configurado ? 'ENCONTRADO' : 'NO ENCONTRADO'}`);
    console.log('');

    if (!validacion.ok) {
        console.log(`❌ Configuración GRE incompleta: ${validacion.faltantes.join(', ')}`);
        console.log('');
        console.log(
            config.modo === 'PRODUCCION'
                ? '⚠️ PRODUCCIÓN NO debe habilitarse hasta corregir todos los valores anteriores.'
                : 'ℹ️ El módulo puede permanecer en VALIDACION_LOCAL, pero la firma/envío real seguirá bloqueada.'
        );
        process.exitCode = 1;
        return;
    }

    console.log('✅ Configuración GRE válida.');
    console.log(
        config.modo === 'PRODUCCION'
            ? '⚠️ PRODUCCIÓN activa: una emisión real puede tener efecto tributario/logístico.'
            : 'ℹ️ VALIDACION_LOCAL activa: no se transmite a SUNAT.'
    );
    console.log('');
    console.log('No se muestran tokens, Clave SOL ni contraseñas.');

} catch (error) {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
}
