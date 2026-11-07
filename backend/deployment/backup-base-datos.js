require('dotenv').config();

const path = require('path');

const {
    ejecutarConsulta
} = require('../config/db');


function nombreSeguroBaseDatos(nombre) {

    const valor =
        String(nombre || '').trim();

    if (
        !/^[A-Za-z0-9_\-]+$/.test(valor)
    ) {

        throw new Error(
            'DB_DATABASE contiene caracteres no permitidos para generar el respaldo'
        );

    }

    return valor;

}


function marcaTiempo() {

    return new Date()
        .toISOString()
        .replace(/[:.]/g, '-');

}


async function generarBackupBaseDatos() {

    const baseDatos =
        nombreSeguroBaseDatos(
            process.env.DB_DATABASE
        );


    const rutas =
        await ejecutarConsulta(
            `
            SELECT
                CAST(
                    SERVERPROPERTY(
                        'InstanceDefaultBackupPath'
                    )
                    AS NVARCHAR(4000)
                ) AS ruta_backup
            `
        );


    const carpeta =
        String(
            rutas[0]?.ruta_backup || ''
        ).trim();


    if (
        !carpeta
    ) {

        throw new Error(
            'SQL Server no informó su directorio predeterminado de backups'
        );

    }


    const archivo =
        `${baseDatos}_FASE2_${marcaTiempo()}.bak`;


    const rutaBackup =
        path.win32.join(
            carpeta,
            archivo
        );


    const baseEscapada =
        baseDatos.replace(
            /]/g,
            ']]'
        );


    await ejecutarConsulta(
        `
        DECLARE @ruta NVARCHAR(4000) = ?;

        BACKUP DATABASE [${baseEscapada}]
        TO DISK = @ruta
        WITH
            COPY_ONLY,
            INIT,
            CHECKSUM,
            STATS = 10;

        RESTORE VERIFYONLY
        FROM DISK = @ruta
        WITH CHECKSUM;
        `,
        [
            rutaBackup
        ]
    );


    return rutaBackup;

}


if (
    require.main === module
) {

    (async () => {

        console.log('');
        console.log(
            '=============================================='
        );
        console.log(
            ' DMV - BACKUP BASE DE DATOS'
        );
        console.log(
            '=============================================='
        );
        console.log('');


        try {

            const ruta =
                await generarBackupBaseDatos();


            console.log(
                '✅ Backup SQL Server creado y verificado.'
            );

            console.log(
                `Ruta: ${ruta}`
            );


            process.exit(0);


        } catch (error) {

            console.error(
                '❌ No se pudo crear/verificar el backup de SQL Server.'
            );

            console.error(
                error.message ||
                error
            );


            process.exit(1);

        }

    })();

}


module.exports = {
    generarBackupBaseDatos
};
