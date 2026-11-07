const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

function leer(ruta) {
    return fs.readFileSync(
        path.join(ROOT, ruta),
        'utf8'
    );
}

test(
    'cotizaciones: alta de cabecera y detalle es transaccional',
    () => {
        const codigo =
            leer(
                'backend/controllers/cotizaciones.controller.js'
            );

        const inicio =
            codigo.indexOf(
                'async function registrarCotizacion'
            );

        const fin =
            codigo.indexOf(
                'async function actualizarEstadoCotizacion',
                inicio
            );

        const funcion =
            codigo.slice(
                inicio,
                fin
            );

        assert.match(
            funcion,
            /SET XACT_ABORT ON/
        );

        assert.match(
            funcion,
            /BEGIN TRANSACTION/
        );

        assert.match(
            funcion,
            /ROLLBACK TRANSACTION/
        );
    }
);


test(
    'compras: compra, stock, kardex y caja usan una transacción',
    () => {
        const codigo =
            leer(
                'backend/controllers/compras.controller.js'
            );

        const inicio =
            codigo.indexOf(
                'async function registrarCompra'
            );

        const fin =
            codigo.indexOf(
                'module.exports',
                inicio
            );

        const funcion =
            codigo.slice(
                inicio,
                fin
            );

        assert.match(
            funcion,
            /BEGIN TRANSACTION/
        );

        assert.match(
            funcion,
            /ENTRADA_COMPRA/
        );

        assert.match(
            funcion,
            /MovimientosCaja/
        );

        assert.match(
            funcion,
            /ROLLBACK TRANSACTION/
        );
    }
);


test(
    'ventas: bloquea concurrencia y no vende cotizaciones vencidas',
    () => {
        const codigo =
            leer(
                'backend/controllers/ventas.controller.js'
            );

        assert.match(
            codigo,
            /Cotizaciones WITH \(UPDLOCK, HOLDLOCK\)/
        );

        assert.match(
            codigo,
            /fecha_vencimiento IS NULL/
        );

        assert.match(
            codigo,
            /CAST\(fecha_vencimiento AS DATE\) >= CAST\(GETDATE\(\) AS DATE\)/
        );
    }
);


test(
    'migración empresarial impide duplicidad crítica',
    () => {
        const codigo =
            leer(
                'backend/migrations/robustez-empresarial.migration.js'
            );

        assert.match(
            codigo,
            /UX_Ventas_IdCotizacion/
        );

        assert.match(
            codigo,
            /UX_DetalleCotizacion_CotizacionProducto/
        );

        assert.match(
            codigo,
            /UX_DetalleCompra_CompraProducto/
        );

        assert.match(
            codigo,
            /UX_Caja_UnicaAbierta/
        );
    }
);


test(
    'errores SQL internos se ocultan en producción en flujos reforzados',
    () => {
        const cotizaciones =
            leer(
                'backend/controllers/cotizaciones.controller.js'
            );

        const compras =
            leer(
                'backend/controllers/compras.controller.js'
            );

        const caja =
            leer(
                'backend/controllers/caja.controller.js'
            );

        assert.match(
            cotizaciones,
            /NODE_ENV !== 'production'/
        );

        assert.match(
            compras,
            /NODE_ENV !== 'production'/
        );

        assert.match(
            caja,
            /NODE_ENV !== 'production'/
        );
    }
);
