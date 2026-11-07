require('dotenv').config();

const bcrypt =
    require('bcrypt');

const {
    ejecutarConsulta
} =
    require('./config/db');


/* =========================================================
   CREAR ADMINISTRADOR
   ========================================================= */

async function crearAdministrador() {

    try {

        const usuario =
            String(
                process.env.ADMIN_USERNAME ||
                'admin'
            ).trim();


        const password =
            String(
                process.env.ADMIN_PASSWORD ||
                ''
            );


        const nombres =
            String(
                process.env.ADMIN_NOMBRES ||
                'Administrador'
            ).trim();


        const apellidos =
            String(
                process.env.ADMIN_APELLIDOS ||
                'DMV'
            ).trim();


        const correo =
            String(
                process.env.ADMIN_CORREO ||
                'admin@dmv.local'
            ).trim();


        /* =================================================
           VALIDAR CONTRASEÑA
           ================================================= */

        if (
            !password
        ) {

            throw new Error(
                'ADMIN_PASSWORD no está configurada.'
            );

        }


        if (
            password.length <
            10
        ) {

            throw new Error(
                'ADMIN_PASSWORD debe contener al menos 10 caracteres.'
            );

        }


        console.log('');

        console.log(
            '=========================================='
        );

        console.log(
            'CREANDO USUARIO ADMINISTRADOR'
        );

        console.log(
            '=========================================='
        );


        /* =================================================
           COMPROBAR SI YA EXISTE
           ================================================= */

        const existentes =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_usuario

                FROM Usuarios

                WHERE usuario = ?
                `,
                [
                    usuario
                ]
            );


        if (
            existentes.length >
            0
        ) {

            console.log(
                `ℹ️ El usuario "${usuario}" ya existe.`
            );

            console.log(
                'No se realizó ningún cambio.'
            );

            return;

        }


        /* =================================================
           OBTENER ROL ADMINISTRADOR
           ================================================= */

        const roles =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_rol

                FROM Roles

                WHERE
                    nombre_rol = ?
                    AND estado = 1
                `,
                [
                    'ADMINISTRADOR'
                ]
            );


        if (
            roles.length ===
            0
        ) {

            throw new Error(
                'No existe el rol ADMINISTRADOR activo.'
            );

        }


        const idRol =
            roles[0]
                .id_rol;


        /* =================================================
           HASH BCRYPT
           ================================================= */

        const passwordHash =
            await bcrypt.hash(
                password,
                12
            );


        /* =================================================
           INSERTAR USUARIO
           ================================================= */

        await ejecutarConsulta(
            `
            INSERT INTO Usuarios
            (
                id_rol,
                nombres,
                apellidos,
                correo,
                usuario,
                password_hash,
                estado
            )
            VALUES
            (
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                1
            )
            `,
            [
                idRol,
                nombres,
                apellidos,
                correo,
                usuario,
                passwordHash
            ]
        );


        console.log('');

        console.log(
            '✅ Administrador creado correctamente.'
        );

        console.log(
            `✅ Usuario: ${usuario}`
        );

        console.log(
            '✅ La contraseña no fue almacenada en el código fuente.'
        );


    } catch (error) {

        console.log('');

        console.error(
            '❌ No se pudo crear el administrador.'
        );

        console.error(
            error.message
        );


        process.exitCode =
            1;

    }

}


crearAdministrador();