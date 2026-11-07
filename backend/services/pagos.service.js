const {
    ejecutarConsulta
} = require('../config/db');


const METODOS_PAGO = [
    'EFECTIVO',
    'YAPE',
    'PLIN',
    'TRANSFERENCIA',
    'TARJETA',
    'CREDITO'
];


let inicializacion = null;


function normalizarMetodoPago(valor) {

    const metodo =
        String(valor || 'EFECTIVO')
            .trim()
            .toUpperCase();


    if (
        !METODOS_PAGO.includes(
            metodo
        )
    ) {

        return null;

    }


    return metodo;

}


function requiereCaja(
    metodoPago
) {

    return metodoPago !== 'CREDITO';

}


async function asegurarEsquemaPagos() {

    if (
        inicializacion
    ) {

        return inicializacion;

    }


    inicializacion =
        ejecutarConsulta(
            `
            IF COL_LENGTH('dbo.Ventas', 'metodo_pago') IS NULL
            BEGIN
                ALTER TABLE Ventas
                ADD metodo_pago VARCHAR(30) NULL;
            END;

            IF COL_LENGTH('dbo.Compras', 'metodo_pago') IS NULL
            BEGIN
                ALTER TABLE Compras
                ADD metodo_pago VARCHAR(30) NULL;
            END;

            UPDATE Ventas
            SET metodo_pago = 'EFECTIVO'
            WHERE metodo_pago IS NULL
               OR LTRIM(RTRIM(metodo_pago)) = '';

            UPDATE Compras
            SET metodo_pago = 'EFECTIVO'
            WHERE metodo_pago IS NULL
               OR LTRIM(RTRIM(metodo_pago)) = '';
            `
        )
        .catch(
            error => {

                inicializacion = null;
                throw error;

            }
        );


    return inicializacion;

}


module.exports = {
    METODOS_PAGO,
    normalizarMetodoPago,
    requiereCaja,
    asegurarEsquemaPagos
};
