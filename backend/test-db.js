require('dotenv').config();

const { conectarDB } = require('./config/db');

async function probarConexion() {
    try {
        console.log('==========================================');
        console.log('PRUEBA DE CONEXIÓN - DMV APF2');
        console.log('==========================================');

        const pool = await conectarDB();

        const resultado = await pool.request().query(`
            SELECT
                DB_NAME() AS base_datos,
                @@SERVERNAME AS servidor,
                GETDATE() AS fecha_servidor
        `);

        console.log('');
        console.log('✅ CONEXIÓN EXITOSA');
        console.log('');
        console.log(resultado.recordset[0]);

        const tablas = await pool.request().query(`
            SELECT TABLE_NAME
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        `);

        console.log('');
        console.log('TABLAS ENCONTRADAS:');

        tablas.recordset.forEach((tabla) => {
            console.log('✅', tabla.TABLE_NAME);
        });

        process.exit(0);

    } catch (error) {
        console.log('');
        console.log('❌ ERROR DE CONEXIÓN');
        console.log('');
        console.error(error.message);

        process.exit(1);
    }
}

probarConexion();