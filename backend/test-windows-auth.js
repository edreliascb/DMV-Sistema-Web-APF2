const sql = require('msnodesqlv8');

const connectionString =
    'Driver={ODBC Driver 18 for SQL Server};' +
    'Server=LAPTOP-52NPUUTF\\SQLEXPRESS;' +
    'Database=DMV_APF2_DB;' +
    'Trusted_Connection=Yes;' +
    'TrustServerCertificate=Yes;';

console.log('==========================================');
console.log('PRUEBA DIRECTA CON MSNODESQLV8');
console.log('==========================================');

sql.query(
    connectionString,
    `
    SELECT
        DB_NAME() AS base_datos,
        @@SERVERNAME AS servidor,
        SUSER_SNAME() AS usuario_windows,
        GETDATE() AS fecha_servidor
    `,
    (error, rows) => {

        if (error) {

            console.log('');
            console.log('❌ ERROR REAL DE CONEXIÓN');
            console.dir(error, { depth: null });

            return;
        }

        console.log('');
        console.log('✅ CONEXIÓN EXITOSA');
        console.log('');

        console.table(rows);
    }
);