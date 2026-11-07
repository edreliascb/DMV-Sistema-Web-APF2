require('dotenv').config();

const bcrypt = require('bcrypt');

const {
    ejecutarConsulta
} = require('./config/db');


async function crearTecnico() {

    try {

        const usuario =
            String(
                process.env.TECNICO_USERNAME ||
                'tecnico1'
            ).trim();

        const password =
            String(
                process.env.TECNICO_PASSWORD ||
                ''
            );

        const nombres =
            String(
                process.env.TECNICO_NOMBRES ||
                'Técnico'
            ).trim();

        const apellidos =
            String(
                process.env.TECNICO_APELLIDOS ||
                'DMV'
            ).trim();

        const correo =
            String(
                process.env.TECNICO_CORREO ||
                'tecnico@dmv.local'
            ).trim();


        if (!password) {

            throw new Error(
                'TECNICO_PASSWORD no está configurada.'
            );

        }


        if (password.length < 10) {

            throw new Error(
                'TECNICO_PASSWORD debe contener al menos 10 caracteres.'
            );

        }


        console.log('');
        console.log('==========================================');
        console.log('CREANDO USUARIO TÉCNICO');
        console.log('==========================================');


        /* =================================================
           BUSCAR ROL TÉCNICO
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
                    'TECNICO'
                ]
            );


        if (roles.length === 0) {

            throw new Error(
                'No existe el rol TECNICO activo.'
            );

        }


        const idRol =
            roles[0].id_rol;


        /* =================================================
           VERIFICAR SI YA EXISTE
           ================================================= */

        const existente =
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


        if (existente.length > 0) {

            console.log(
                `ℹ️ El usuario "${usuario}" ya existe.`
            );

            console.log(
                'No se realizó ningún cambio.'
            );

            return;

        }


        /* =================================================
           CIFRAR CONTRASEÑA
           ================================================= */

        const passwordHash =
            await bcrypt.hash(
                password,
                12
            );


        /* =================================================
           INSERTAR
           ================================================= */

        const resultado =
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
                    estado,
                    fecha_registro
                )

                OUTPUT
                    INSERTED.id_usuario

                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    1,
                    GETDATE()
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
            '✅ TÉCNICO CREADO CORRECTAMENTE'
        );

        console.log(
            'ID:',
            resultado[0].id_usuario
        );

        console.log(
            `Usuario: ${usuario}`
        );

        console.log(
            '✅ La contraseña no fue almacenada ni mostrada por el código.'
        );


    } catch (error) {

        console.log('');
        console.error(
            '❌ ERROR CREANDO TÉCNICO'
        );

        console.error(
            error.message || error
        );

        process.exitCode = 1;

    }

}


crearTecnico();
