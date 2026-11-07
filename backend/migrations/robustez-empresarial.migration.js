require('dotenv').config();

const {
    ejecutarConsulta
} = require('../config/db');

const {
    generarBackupBaseDatos
} = require('../deployment/backup-base-datos');

const {
    verificarIntegridad
} = require('../deployment/verificar-integridad');


async function aplicarRobustezEmpresarial() {

    console.log('');
    console.log(
        '=============================================='
    );
    console.log(
        ' DMV - MIGRACIÓN ROBUSTEZ EMPRESARIAL'
    );
    console.log(
        '=============================================='
    );
    console.log('');


    const integridad =
        await verificarIntegridad();


    if (
        !integridad.ok
    ) {

        console.error(
            '❌ La migración fue cancelada porque la BD contiene inconsistencias.'
        );


        for (
            const error
            of integridad.errores
        ) {

            console.error(
                `   - ${error}`
            );

        }


        throw new Error(
            'Corrija las inconsistencias antes de aplicar restricciones empresariales'
        );

    }


    console.log(
        '✅ Prevalidación de integridad superada.'
    );


    const rutaBackup =
        await generarBackupBaseDatos();


    console.log(
        '✅ Backup SQL Server creado y verificado antes de migrar.'
    );

    console.log(
        `   ${rutaBackup}`
    );


    await ejecutarConsulta(
        `
        SET XACT_ABORT ON;

        BEGIN TRY

            BEGIN TRANSACTION;


            IF NOT EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID('dbo.Ventas')
                    AND name =
                        'UX_Ventas_IdCotizacion'
            )
            BEGIN

                CREATE UNIQUE INDEX
                    UX_Ventas_IdCotizacion

                ON dbo.Ventas(
                    id_cotizacion
                )

                WHERE
                    id_cotizacion IS NOT NULL;

            END;


            IF NOT EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID(
                            'dbo.DetalleCotizacion'
                        )
                    AND name =
                        'UX_DetalleCotizacion_CotizacionProducto'
            )
            BEGIN

                CREATE UNIQUE INDEX
                    UX_DetalleCotizacion_CotizacionProducto

                ON dbo.DetalleCotizacion
                (
                    id_cotizacion,
                    id_producto
                );

            END;


            IF NOT EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID(
                            'dbo.DetalleCompra'
                        )
                    AND name =
                        'UX_DetalleCompra_CompraProducto'
            )
            BEGIN

                CREATE UNIQUE INDEX
                    UX_DetalleCompra_CompraProducto

                ON dbo.DetalleCompra
                (
                    id_compra,
                    id_producto
                );

            END;


            IF NOT EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID('dbo.Caja')
                    AND name =
                        'UX_Caja_UnicaAbierta'
            )
            BEGIN

                CREATE UNIQUE INDEX
                    UX_Caja_UnicaAbierta

                ON dbo.Caja(
                    estado
                )

                WHERE
                    estado = 'ABIERTA';

            END;


            COMMIT TRANSACTION;

        END TRY

        BEGIN CATCH

            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;

            THROW;

        END CATCH;
        `
    );


    console.log('');
    console.log(
        '✅ Restricciones empresariales aplicadas:'
    );

    console.log(
        '   - Una cotización no puede tener dos ventas.'
    );

    console.log(
        '   - Un producto no puede repetirse en el detalle de una cotización.'
    );

    console.log(
        '   - Un producto no puede repetirse en el detalle de una compra.'
    );

    console.log(
        '   - Solo puede existir una caja ABIERTA.'
    );


    return {
        backup:
            rutaBackup
    };

}


if (
    require.main === module
) {

    aplicarRobustezEmpresarial()
        .then(
            () => {

                console.log('');
                console.log(
                    '✅ FASE 2 - MIGRACIÓN COMPLETADA.'
                );


                process.exit(0);

            }
        )
        .catch(
            error => {

                console.error('');
                console.error(
                    '❌ FASE 2 - MIGRACIÓN CANCELADA.'
                );

                console.error(
                    error.message ||
                    error
                );


                process.exit(1);

            }
        );

}


module.exports = {
    aplicarRobustezEmpresarial
};
