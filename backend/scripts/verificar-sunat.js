require('dotenv').config();

const {
    obtenerConfiguracionSUNAT,
    validarConfiguracionSUNAT
} = require('../services/sunat.service');

console.log('');
console.log('==============================================');
console.log(' DMV - VERIFICACIÓN INTEGRACIÓN SUNAT');
console.log('==============================================');
console.log('');

try {
    const config = obtenerConfiguracionSUNAT();
    const validacion = validarConfiguracionSUNAT();

    console.log(`Modo              : ${config.modo}`);
    console.log(`RUC               : ${config.ruc || '(sin configurar)'}`);
    console.log(`Endpoint          : ${config.endpoint}`);
    console.log(`Usuario SOL       : ${config.sol_usuario ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
    console.log(`Clave SOL         : ${config.sol_clave_configurada ? 'CONFIGURADA' : 'NO CONFIGURADA'}`);
    console.log(`Certificado       : ${config.certificado_configurado ? 'ENCONTRADO' : 'NO ENCONTRADO'}`);
    console.log('');

    if (!validacion.ok) {
        if (validacion.faltantes?.length) {
            console.log(`❌ Faltan valores: ${validacion.faltantes.join(', ')}`);
        } else {
            console.log('❌ El certificado digital no está vigente.');
        }
        process.exitCode = 1;
    } else {
        console.log('✅ Configuración SUNAT válida.');
        console.log(`✅ Certificado vigente hasta: ${validacion.certificado.valido_hasta}`);
        console.log('');
        console.log(
            config.modo === 'PRODUCCION'
                ? '⚠️  PRODUCCIÓN activa: los envíos tendrán efecto tributario real.'
                : 'ℹ️  BETA oficial activa: permite validar integración sin efecto tributario.'
        );
    }

} catch (error) {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
}
