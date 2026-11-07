require('dotenv').config();

const {
    ejecutarConsulta
} = require('../config/db');


async function revertirRestricciones() {

    console.log('');
    console.log(
        '=============================================='
    );
    console.log(
        ' DMV - REVERTIR RESTRICCIONES FASE 2'
    );
    console.log(
        '=============================================='
    );
    console.log('');


    await ejecutarConsulta(
        `
        SET XACT_ABORT ON;

        BEGIN TRY

            BEGIN TRANSACTION;


            IF EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID('dbo.Ventas')
                    AND name =
                        'UX_Ventas_IdCotizacion'
            )
            DROP INDEX
                UX_Ventas_IdCotizacion
            ON dbo.Ventas;


            IF EXISTS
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
            DROP INDEX
                UX_DetalleCotizacion_CotizacionProducto
            ON dbo.DetalleCotizacion;


            IF EXISTS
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
            DROP INDEX
                UX_DetalleCompra_CompraProducto
            ON dbo.DetalleCompra;


            IF EXISTS
            (
                SELECT 1
                FROM sys.indexes
                WHERE
                    object_id =
                        OBJECT_ID('dbo.Caja')
                    AND name =
                        'UX_Caja_UnicaAbierta'
            )
            DROP INDEX
                UX_Caja_UnicaAbierta
            ON dbo.Caja;


            COMMIT TRANSACTION;

        END TRY

        BEGIN CATCH

            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;

            THROW;

        END CATCH;
        `
    );


    console.log(
        '✅ Índices de robustez retirados.'
    );

    console.log(
        'ℹ️ No se eliminó ni modificó información empresarial.'
    );

}


revertirRestricciones()
    .then(
        () => process.exit(0)
    )
    .catch(
        error => {

            console.error(
                '❌ No se pudo revertir la FASE 2.'
            );

            console.error(
                error.message ||
                error
            );

            process.exit(1);

        }
    );
