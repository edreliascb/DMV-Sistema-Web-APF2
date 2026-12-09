/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   PERMISOS VISUALES POR ROL
   ========================================================= */

(() => {

    /* =====================================================
       MATRIZ DE ACCESO VISUAL
       ===================================================== */

    const permisosPorRol = {

        ADMINISTRADOR: [
            'respaldos-dmv',
            'portal-proveedores-dmv',
            'portal-clientes-dmv',
            'bi-dmv',
            'calidad-dmv',
            'evaluacion-proveedores-dmv',
            'crm-dmv',
            'despachos-dmv',
            'activos-dmv',
            'rrhh-dmv',
            'documentos-dmv',
            'fichas-dmv',
            'proyectos-dmv',
            'taller-dmv',
            'mantenimiento-dmv',
            'garantias-dmv',
            'dashboard',
            'solicitudes',
            'cambios',
            'capacidad',
            'auditoria',
            'whatsapp',
            'usuarios',
            'reportes',
            'clientes',
            'productos',
            'almacen',
            'cotizaciones',
            'ventas',
            'comprobantes',
            'gre',
            'whatsapp',
            'servicios',
            'rendimiento',
            'proveedores',
            'compras',
            'abastecimiento',
            'caja',
            'finanzas'
        ],


        VENTAS: [
            'dashboard',
            'solicitudes',
            'clientes',
            'productos',
            'cotizaciones',
            'ventas',
            'comprobantes',
            'gre',
            'servicios',
            'finanzas'
        ],


        TECNICO: [
            'dashboard',
            'solicitudes',
            'servicios',
            'rendimiento'
        ],


        CAJA: [
            'dashboard',
            'solicitudes',
            'comprobantes',
            'gre',
            'whatsapp',
            'proveedores',
            'compras',
            'abastecimiento',
            'almacen',
            'caja',
            'finanzas'
        ]

    };


    /* =====================================================
       OBTENER USUARIO ACTUAL
       ===================================================== */

    function obtenerUsuarioActual() {

        try {

            return JSON.parse(
                localStorage.getItem(
                    'dmv_usuario'
                ) || 'null'
            );

        } catch (error) {

            console.error(
                'No se pudo leer el usuario:',
                error
            );


            return null;

        }

    }


    /* =====================================================
       APLICAR PERMISOS DEL MENÚ
       ===================================================== */

    function aplicarPermisosVisuales() {

        const usuario =
            obtenerUsuarioActual();


        if (
            !usuario
        ) {

            return;

        }


        const rol =
            String(
                usuario.rol || ''
            )
                .trim()
                .toUpperCase();


        const permisos =
            permisosPorRol[rol] || [
                'dashboard'
            ];


        const botones =
            document.querySelectorAll(
                '.nav-item'
            );


        botones.forEach(
            boton => {

                const seccion =
                    boton.dataset.section;


                if (
                    permisos.includes(
                        seccion
                    )
                ) {

                    boton.classList.remove(
                        'hidden'
                    );

                } else {

                    boton.classList.add(
                        'hidden'
                    );

                }

            }
        );


        aplicarPermisosBotones(
            rol
        );

    }


    /* =====================================================
       BOTONES ESPECÍFICOS
       ===================================================== */

    function aplicarPermisosBotones(
        rol
    ) {

        /* =================================================
           CLIENTES
           ================================================= */

        const btnNuevoCliente =
            document.getElementById(
                'btnNuevoCliente'
            );


        if (
            btnNuevoCliente
        ) {

            btnNuevoCliente.classList.toggle(
                'hidden',

                ![
                    'ADMINISTRADOR',
                    'VENTAS'
                ].includes(
                    rol
                )
            );

        }


        /* =================================================
           PRODUCTOS
           ================================================= */

        const btnNuevoProducto =
            document.getElementById(
                'btnNuevoProducto'
            );


        if (
            btnNuevoProducto
        ) {

            btnNuevoProducto.classList.toggle(
                'hidden',

                rol !==
                'ADMINISTRADOR'
            );

        }


        /* =================================================
           COTIZACIONES
           ================================================= */

        const btnNuevaCotizacion =
            document.getElementById(
                'btnNuevaCotizacion'
            );


        if (
            btnNuevaCotizacion
        ) {

            btnNuevaCotizacion.classList.toggle(
                'hidden',

                ![
                    'ADMINISTRADOR',
                    'VENTAS'
                ].includes(
                    rol
                )
            );

        }


        /* =================================================
           SERVICIOS
           ================================================= */

        const btnNuevoServicio =
            document.getElementById(
                'btnNuevoServicio'
            );


        if (
            btnNuevoServicio
        ) {

            btnNuevoServicio.classList.toggle(
                'hidden',

                ![
                    'ADMINISTRADOR',
                    'VENTAS'
                ].includes(
                    rol
                )
            );

        }


        /* =================================================
           PROVEEDORES
           ================================================= */

        const btnNuevoProveedor =
            document.getElementById(
                'btnNuevoProveedor'
            );


        if (
            btnNuevoProveedor
        ) {

            btnNuevoProveedor.classList.toggle(
                'hidden',

                rol !==
                'ADMINISTRADOR'
            );

        }


        /* =================================================
           COMPRAS
           ================================================= */

        const btnNuevaCompra =
            document.getElementById(
                'btnNuevaCompra'
            );


        if (
            btnNuevaCompra
        ) {

            btnNuevaCompra.classList.toggle(
                'hidden',

                rol !==
                'ADMINISTRADOR'
            );

        }

    }


    /* =====================================================
       EVITAR ACCESO VISUAL A MÓDULOS NO AUTORIZADOS
       ===================================================== */

    function protegerNavegacion() {

        document.addEventListener(
            'click',

            event => {

                const boton =
                    event.target.closest(
                        '.nav-item'
                    );


                if (
                    !boton
                ) {

                    return;

                }


                const usuario =
                    obtenerUsuarioActual();


                if (
                    !usuario
                ) {

                    return;

                }


                const rol =
                    String(
                        usuario.rol || ''
                    )
                        .trim()
                        .toUpperCase();


                const permisos =
                    permisosPorRol[rol] || [
                        'dashboard'
                    ];


                const seccion =
                    boton.dataset.section;


                if (
                    !permisos.includes(
                        seccion
                    )
                ) {

                    event.preventDefault();

                    event.stopImmediatePropagation();


                    console.warn(
                        `Acceso visual bloqueado: ${rol} → ${seccion}`
                    );

                }

            },
            true
        );

    }


    /* =====================================================
       DETECTAR INICIO DE SESIÓN SIN RECARGAR
       ===================================================== */

    function observarInicioSesion() {

        const appView =
            document.getElementById(
                'appView'
            );


        if (
            !appView
        ) {

            return;

        }


        const observer =
            new MutationObserver(
                () => {

                    if (
                        !appView.classList.contains(
                            'hidden'
                        )
                    ) {

                        setTimeout(
                            aplicarPermisosVisuales,
                            50
                        );

                    }

                }
            );


        observer.observe(
            appView,
            {
                attributes: true,
                attributeFilter: [
                    'class'
                ]
            }
        );

    }


    /* =====================================================
       INICIO
       ===================================================== */

    document.addEventListener(
        'DOMContentLoaded',

        () => {

            protegerNavegacion();

            observarInicioSesion();


            setTimeout(
                aplicarPermisosVisuales,
                100
            );

        }
    );


    /* =====================================================
       FUNCIÓN DISPONIBLE PARA OTROS MÓDULOS
       ===================================================== */

    window.aplicarPermisosDMV =
        aplicarPermisosVisuales;

})();