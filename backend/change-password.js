require('dotenv').config();

const bcrypt =
    require('bcrypt');

const {
    ejecutarConsulta
} =
    require('./config/db');


/* =========================================================
   CAMBIAR CONTRASEÑA
   ========================================================= */

async function cambiarPassword() {

    try {

        const usuario =
            String(
                process.env.PASSWORD_USER ||
                ''
            ).trim();


        const nuevaPassword =
            String(
                process.env.NEW_PASSWORD ||
                ''
            );


        if (
            !usuario
        ) {

            throw new Error(
                'PASSWORD_USER no está configurado.'
            );

        }


        if (
            nuevaPassword.length <
            10
        ) {

            throw new Error(
                'La nueva contraseña debe contener al menos 10 caracteres.'
            );

        }


        const usuarios =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_usuario,
                    usuario

                FROM Usuarios

                WHERE
                    usuario = ?
                    AND estado = 1
                `,
                [
                    usuario
                ]
            );


        if (
            usuarios.length ===
            0
        ) {

            throw new Error(
                'Usuario no encontrado o inactivo.'
            );

        }


        const passwordHash =
            await bcrypt.hash(
                nuevaPassword,
                12
            );


        await ejecutarConsulta(
            `
            UPDATE Usuarios

            SET password_hash = ?

            WHERE id_usuario = ?
            `,
            [
                passwordHash,
                usuarios[0].id_usuario
            ]
        );


        console.log('');

        console.log(
            '=========================================='
        );

        console.log(
            'CAMBIO DE CONTRASEÑA'
        );

        console.log(
            '=========================================='
        );

        console.log(
            `✅ Usuario: ${usuarios[0].usuario}`
        );

        console.log(
            '✅ Contraseña actualizada correctamente.'
        );

        console.log(
            '✅ La contraseña no fue almacenada en el código.'
        );


    } catch (error) {

        console.log('');

        console.error(
            '❌ No se pudo cambiar la contraseña.'
        );

        console.error(
            error.message
        );


        process.exitCode =
            1;

    }

}


cambiarPassword();