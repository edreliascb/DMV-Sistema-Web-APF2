const {
    consultarDni,
    consultarRuc,
    obtenerConfiguracion
} = require('../services/datos-peru.service');


async function consultaDni(req, res) {

    try {

        const datos =
            await consultarDni(
                req.params.dni
            );

        return res.status(200).json({
            success: true,
            datos
        });

    } catch (error) {

        console.error(
            'Error consulta DNI:',
            error.message
        );

        return res
            .status(error.status || 500)
            .json({
                success: false,
                mensaje:
                    error.message ||
                    'No fue posible consultar el DNI',
                codigo:
                    error.codigo ||
                    'DATOS_PERU_ERROR'
            });
    }
}


async function consultaRuc(req, res) {

    try {

        const datos =
            await consultarRuc(
                req.params.ruc
            );

        return res.status(200).json({
            success: true,
            datos
        });

    } catch (error) {

        console.error(
            'Error consulta RUC:',
            error.message
        );

        return res
            .status(error.status || 500)
            .json({
                success: false,
                mensaje:
                    error.message ||
                    'No fue posible consultar el RUC',
                codigo:
                    error.codigo ||
                    'DATOS_PERU_ERROR'
            });
    }
}


async function configuracion(req, res) {

    return res.status(200).json({
        success: true,
        configuracion:
            obtenerConfiguracion()
    });
}


module.exports = {
    consultaDni,
    consultaRuc,
    configuracion
};
