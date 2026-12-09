// Generado desde docs/api/openapi.json (API-08). No lo edites a mano: cambia el backend,
// regenera la especificacion y corre `node libs/api-contrato/scripts/generar.mjs`.
export interface paths {
    "/auditoria/global": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Navegador global de auditoria (Fase C, punto 5) -- a diferencia de
         *     index() (embebido por registro, sin permiso propio), esta SI exige
         *     un permiso dedicado (auditoria.ver): aqui no hay una vista de
         *     registro de la que "heredar" la autorizacion, es una pantalla de
         *     administracion que ve TODOS los cambios del tenant de una vez
         */
        get: operations["auditoria.global"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/user": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description `UsuarioResource` */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data: components["schemas"]["UsuarioResource"];
                        };
                    };
                };
                401: components["responses"]["AuthenticationException"];
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/apartados": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["apartado.index"];
        put?: never;
        post: operations["apartado.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/apartados/{apartado}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["apartado.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/apartados/{apartado}/abonos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["apartado.registrarAbono"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/apartados/{apartado}/liquidar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["apartado.liquidar"];
        trace?: never;
    };
    "/apartados/{apartado}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["apartado.cancelar"];
        trace?: never;
    };
    "/atributos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Listado uniforme; con `con_valores=1`, la lista completa con valores para el formulario de variante */
        get: operations["atributo.index"];
        put?: never;
        post: operations["atributo.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/atributos/{atributo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["atributo.show"];
        put: operations["atributo.update"];
        post?: never;
        delete: operations["atributo.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/atributos/{atributo}/valores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["atributoValor.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/atributo-valores/{valor}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["atributoValor.update"];
        post?: never;
        delete: operations["atributoValor.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auditoria": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["auditoria.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/supervisores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["autorizacionSupervisor.disponibles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/autorizaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["autorizacionSupervisor.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/actual": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["caja.actual"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/abrir": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["caja.abrir"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/{cajaSesion}/cerrar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Orquestacion: App\Aplicacion\Caja\CerrarCaja */
        patch: operations["caja.cerrar"];
        trace?: never;
    };
    "/caja/remotas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["tpv.cajasRemotas"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/categorias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["categoria.index"];
        put?: never;
        post: operations["categoria.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/categorias/{categoria}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["categoria.show"];
        put: operations["categoria.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/categorias/{categoria}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["categoria.desactivar"];
        trace?: never;
    };
    "/clientes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cliente.index"];
        put?: never;
        post: operations["cliente.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Incluye 'permisos' igual que index() -- la vista de registro se
         *     puede alcanzar tambien navegando directo a /crm/clientes/{id}, no
         *     solo desde el boton "editar" de la lista, asi que necesita su propia
         *     forma de saber si debe mostrar el formulario como editable
         */
        get: operations["cliente.show"];
        put: operations["cliente.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Soft: nunca DELETE fisico -- solo apaga `activo`. "Publico General"
         *     (es_sistema) esta protegido tanto aqui como en el frontend (ver
         *     ClientesListComponent), pero esta es la barrera real: un cliente
         *     distinto al frontend oficial no puede desactivarlo solo porque el
         *     boton estaba oculto
         */
        patch: operations["cliente.desactivar"];
        trace?: never;
    };
    "/ventas/codigo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["tpv.codigoVenta"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/compras": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["compra.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/configuracion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["configuracion.show"];
        put: operations["configuracion.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/configuracion/publica": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Subconjunto de la configuracion que otros modulos necesitan leer sin
         *     tener el permiso configuracion.editar (ej. Inventario, para saber si
         *     debe autogenerar el codigo de barras de una variante nueva -- ver
         *     ProductoVarianteController). A proposito sin middleware `permiso:`
         *     (mismo patron que AuditoriaController::index()): son banderas de
         *     bajo riesgo, no el registro completo de configuracion
         */
        get: operations["configuracion.publica"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/configuracion-seguridad": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["configuracionSeguridad.show"];
        put: operations["configuracionSeguridad.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/terminales/{terminal}/configuracion-tpv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["configuracionTpv.showTerminal"];
        put: operations["configuracionTpv.updateTerminal"];
        post?: never;
        delete: operations["configuracionTpv.destroyTerminal"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/terminales/{terminal}/configuracion-tpv/copiar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["configuracionTpv.copiarTerminal"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/configuracion/tpv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["configuracionTpv.show"];
        put: operations["configuracionTpv.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/consolidado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["consolidadoCaja.show"];
        put?: never;
        post: operations["consolidadoCaja.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["conteoInventario.index"];
        put?: never;
        post: operations["conteoInventario.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["conteoInventario.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}/revision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["conteoInventario.revision"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}/lineas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["conteoInventario.capturar"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}/no-contados-a-cero": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["conteoInventario.noContadosACero"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}/aplicar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["conteoInventario.aplicar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/conteos/{conteo}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["conteoInventario.cancelar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/cortes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["corteCaja.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/cortes/csv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["corteCaja.csv"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/cortes/{corte}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["corteCaja.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/cortes/{corte}/conciliar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["corteCaja.conciliar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/cortes/{corte}/revisar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["corteCaja.revisar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cotizaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cotizacion.index"];
        put?: never;
        post: operations["cotizacion.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cotizaciones/{cotizacion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cotizacion.show"];
        /**
         * DAT-08: las rutas de la cotización la resuelven por ulid (binding); las Actions siguen
         *     recibiendo el id interno y bloqueando por él
         */
        put: operations["cotizacion.update"];
        post?: never;
        delete: operations["cotizacion.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cotizaciones/{cotizacion}/convertir": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cotizacion.convertir"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/interacciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["crmAvanzado.interacciones"];
        put?: never;
        post: operations["crmAvanzado.crearInteraccion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/loyalty": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["crmAvanzado.loyalty"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/loyalty/ajustar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["crmAvanzado.ajustarPuntos"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/crm/campanas/enviar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["crmAvanzado.enviarCampana"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/crm/reporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["crmAvanzado.reporte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/crm/reporte/exportar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["crmAvanzado.exportar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaCobrar.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/reporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaCobrar.reporte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/reporte/exportar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaCobrar.exportar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/clientes/{cliente}/credito": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaCobrar.creditoCliente"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/{cuentaCobrar}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaCobrar.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/{cuentaCobrar}/abonos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * DAT-08: la ruta resuelve la cuenta por ulid (binding); la Action sigue recibiendo el id
         *     interno y bloqueando por él
         */
        post: operations["cuentaCobrar.registrarAbono"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-cobrar/{cuentaCobrar}/anular": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cuentaCobrar.anular"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaPagar.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar/reporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaPagar.reporte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar/reporte/exportar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaPagar.exportar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar/{cuentaPagar}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cuentaPagar.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar/{cuentaPagar}/pagos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * DAT-08: la ruta resuelve la cuenta por ulid (binding); la Action sigue recibiendo el id
         *     interno y bloqueando por él
         */
        post: operations["cuentaPagar.registrarPago"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cuentas-pagar/{cuentaPagar}/anular": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cuentaPagar.anular"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cupones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cupon.index"];
        put?: never;
        post: operations["cupon.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cupones/{cupon}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cupon.show"];
        put: operations["cupon.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/cupones/{cupon}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["cupon.desactivar"];
        trace?: never;
    };
    "/cupones/validar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Usado desde la pantalla de venta (TPV), no desde este modulo -- por
         *     eso el permiso es `ventas.crear`, no `cupones.ver`: un vendedor
         *     puede aplicar un cupon existente sin poder administrar el catalogo
         *     de cupones. Nunca calcula el descuento en el frontend -- misma
         *     autoridad de precios que VentaService (PrecioService::aplicarCupon()),
         *     que ya valida vigencia y lanza CuponInvalidoException (mapeada a
         *     422 en bootstrap/app.php) si el codigo no existe/esta inactivo/fuera
         *     de rango
         */
        post: operations["cupon.validar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/departamentos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["departamento.index"];
        put?: never;
        post: operations["departamento.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/departamentos/{departamento}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["departamento.show"];
        put: operations["departamento.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/departamentos/{departamento}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["departamento.desactivar"];
        trace?: never;
    };
    "/devoluciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["devolucion.index"];
        put?: never;
        /** Orquestacion: App\Aplicacion\Devoluciones\RegistrarDevolucion */
        post: operations["devolucion.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devoluciones/{devolucion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["devolucion.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dispositivos-confiables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["dispositivosConfiables.index"];
        put?: never;
        post?: never;
        delete: operations["dispositivosConfiables.destroyTodos"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dispositivos-confiables/{dispositivo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete: operations["dispositivosConfiables.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/csv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gasto.csv"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/{gasto}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gasto.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/{gasto}/anular": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["gasto.anular"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gasto.index"];
        put?: never;
        post: operations["gasto.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/categorias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gastoCategoria.index"];
        put?: never;
        post: operations["gastoCategoria.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/categorias/opciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gastoCategoria.opciones"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gastos/categorias/{categoria}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["gastoCategoria.show"];
        put: operations["gastoCategoria.update"];
        post?: never;
        delete: operations["gastoCategoria.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gift-cards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["giftCard.index"];
        put?: never;
        post: operations["giftCard.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gift-cards/saldo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["giftCard.saldo"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gift-cards/{giftCard}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["giftCard.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gift-cards/{giftCard}/recargar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * DAT-08: la ruta resuelve la tarjeta por ulid (binding); la Action sigue recibiendo el id
         *     interno y bloqueando por él
         */
        post: operations["giftCard.recargar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/gift-cards/{giftCard}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["giftCard.cancelar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/{producto}/imagen/{version}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["productos.imagen.ver"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/{producto}/imagen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["imagenProducto.store"];
        delete: operations["imagenProducto.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/plantilla": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["importacionCatalogo.plantilla"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/importacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["importacionCatalogo.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/importacion/{importacion}/aplicar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["importacionCatalogo.aplicar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/exportacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["importacionCatalogo.exportacion"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/apartados/{apartado}/abonos/{abono}/impreso": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["apartados.impresoAbono"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/{cajaSesion}/impreso": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["impresosTpv.corte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/{venta}/impreso": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["impresosTpv.venta"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inicio/resumen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["inicio.resumen"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inicio/serie": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** UI-22: serie de ventas de 7 días, 30 días o 12 meses para la gráfica del Inicio */
        get: operations["inicio.serie"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/lotes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["inventarioLote.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}/kardex": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["kardex.porVariante"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/licencia-local/activar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["licenciaLocal.activar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/licencia-local": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["licenciaLocal.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listaPrecio.index"];
        put?: never;
        post: operations["listaPrecio.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/disponibles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listaPrecio.disponibles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/{lista}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listaPrecio.show"];
        put: operations["listaPrecio.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/{lista}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["listaPrecio.desactivar"];
        trace?: never;
    };
    "/precios/listas/{lista}/items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["listaPrecio.guardarItem"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/{lista}/items/{item}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["listaPrecio.actualizarItem"];
        post?: never;
        delete: operations["listaPrecio.quitarItem"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/{lista}/clientes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["listaPrecio.asignarCliente"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/precios/listas/{lista}/clientes/{asignacion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete: operations["listaPrecio.quitarCliente"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/metodos-pago": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["metodoPago.index"];
        put?: never;
        post: operations["metodoPago.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/metodos-pago/{metodoPago}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["metodoPago.show"];
        put: operations["metodoPago.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/metodos-pago/orden": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * D27: el negocio ordena sus métodos de cobro (también los globales). Devuelve la lista
         *     activa ya en ese orden
         */
        put: operations["metodoPago.ordenar"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/metodos-pago/{metodoPago}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["metodoPago.desactivar"];
        trace?: never;
    };
    "/inventario/motivos-ajuste": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["motivoAjuste.index"];
        put?: never;
        post: operations["motivoAjuste.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/motivos-ajuste/{motivoAjuste}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["motivoAjuste.show"];
        put: operations["motivoAjuste.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/motivos-ajuste/{motivoAjuste}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["motivoAjuste.desactivar"];
        trace?: never;
    };
    "/caja/movimientos-efectivo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["movimientoEfectivo.porCaja"];
        put?: never;
        post: operations["movimientoEfectivo.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/movimientos-efectivo/{movimiento}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["movimientoEfectivo.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/caja/movimientos-efectivo/{movimiento}/anular": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["movimientoEfectivo.anular"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/movimientos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["movimientoInventario.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notas-credito": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["notaCredito.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notas-credito/{notaCredito}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["notaCredito.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/notas-credito": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["notaCredito.activasPorCliente"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/password/change": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cambiar la contrasena estando ya autenticado (a diferencia de
         *     reset(), que es el flujo de "olvide mi contrasena" via token de
         *     correo). Protegida por el middleware dos-factor.reciente en la ruta
         */
        post: operations["passwordReset.cambiar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empleados": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["payroll.empleadosIndex"];
        put?: never;
        post: operations["payroll.empleadosStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empleados/{empleado}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["payroll.empleadosShow"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/nominas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["payroll.nominasIndex"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/nominas/{nomina}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["payroll.nominasShow"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/nominas/generar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["payroll.nominasGenerar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/nominas/{id}/pagar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["payroll.nominasPagar"];
        trace?: never;
    };
    "/pedidos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["pedido.index"];
        put?: never;
        post: operations["pedido.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pedidos/{pedido}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["pedido.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pedidos/{id}/estado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["pedido.cambiarEstado"];
        trace?: never;
    };
    "/pedidos/{id}/repartidor": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["pedido.asignarRepartidor"];
        trace?: never;
    };
    "/perfiles-giro": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Catalogo fijo de perfiles (no es un listado paginado de registros) */
        get: operations["perfilGiro.catalogo"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/configuracion/perfil-giro": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Siembra lo que falte del perfil y lo deja como el perfil del tenant */
        put: operations["perfilGiro.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/permisos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["permiso.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion/pin": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["pinSesion.guardar"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion/bloquear": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["pinSesion.bloquear"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion/desbloquear": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["sesion.desbloquear"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/planes-pago-cliente": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["planPago.index"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/planes-pago-cliente/{plan}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["planPago.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/{venta}/plan-pago": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["planPago.crearPlan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/planes-pago-cliente/{plan}/pagar-cuota": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["planPago.pagarCuota"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}/escalones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["precioEscalon.listar"];
        put: operations["precioEscalon.guardar"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}/presentaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["presentacion.listar"];
        put?: never;
        post: operations["presentacion.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}/presentaciones/{presentacion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["presentacion.update"];
        post?: never;
        delete: operations["presentacion.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/prestamos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["prestamo.index"];
        put?: never;
        post: operations["prestamo.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/prestamos/{prestamo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["prestamo.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/prestamos/{id}/pagos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["prestamo.registrarPago"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/insumos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["produccion.insumosIndex"];
        put?: never;
        post: operations["produccion.insumosStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/insumos/{insumo}/stocks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["produccion.insumoStocks"];
        put?: never;
        post: operations["produccion.insumoStocksStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/recetas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["produccion.recetasIndex"];
        put?: never;
        post: operations["produccion.recetasStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ordenes-produccion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["produccion.ordenesIndex"];
        put?: never;
        post: operations["produccion.ordenesStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ordenes-produccion/{ordenProduccion}/estado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * DAT-08: la ruta resuelve la orden por ulid (binding); la Action sigue recibiendo el id
         *     interno y bloqueando por él
         */
        patch: operations["produccion.ordenesCambiarEstado"];
        trace?: never;
    };
    "/transformaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["produccion.transformacionesIndex"];
        put?: never;
        post: operations["produccion.transformacionStore"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["producto.index"];
        put?: never;
        post: operations["producto.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/rapido": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** D4: alta rápida desde el TPV o la compra, con la existencia en tienda opcional (D15–D17) */
        post: operations["producto.rapido"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/{producto}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["producto.show"];
        put: operations["producto.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/productos/{producto}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Soft: nunca DELETE fisico -- solo apaga `activo` (ver Cliente::desactivar()) */
        patch: operations["producto.desactivar"];
        trace?: never;
    };
    "/productos/{producto}/variantes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["productoVariante.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["productoVariante.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/producto-variantes/{variante}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["productoVariante.desactivar"];
        trace?: never;
    };
    "/proveedores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["proveedor.index"];
        put?: never;
        post: operations["proveedor.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/proveedores/{proveedor}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Soft: nunca DELETE fisico -- solo apaga `activo` (DAT-10, ver DesactivarProveedor) */
        patch: operations["proveedor.desactivar"];
        trace?: never;
    };
    "/reglas-precio": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["reglaPrecio.index"];
        put?: never;
        post: operations["reglaPrecio.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/reglas-precio/{regla}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["reglaPrecio.show"];
        put: operations["reglaPrecio.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/reglas-precio/{regla}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["reglaPrecio.desactivar"];
        trace?: never;
    };
    "/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["rol.index"];
        put?: never;
        post: operations["rol.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/roles/{rol}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["rol.show"];
        put: operations["rol.update"];
        post?: never;
        delete: operations["rol.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sesion.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion/terminales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sesion.terminales"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sesion/terminal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["sesion.elegirTerminal"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sucursales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sucursal.index"];
        put?: never;
        post: operations["sucursalAdministracion.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/administracion/sucursales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sucursalAdministracion.adminIndex"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sucursales/{sucursal}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sucursalAdministracion.show"];
        put: operations["sucursalAdministracion.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sucursales/{sucursal}/estado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["sucursalAdministracion.estado"];
        trace?: never;
    };
    "/terminales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["terminal.index"];
        put?: never;
        post: operations["terminal.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/terminales/{terminal}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["terminal.show"];
        put: operations["terminal.update"];
        post?: never;
        delete: operations["terminal.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["traspaso.index"];
        put?: never;
        post: operations["traspaso.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos/sucursales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** C4: sucursales activas para elegir el destino y filtrar el listado */
        get: operations["traspaso.sucursales"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos/{traspaso}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["traspaso.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos/{traspaso}/impreso": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** C4 (UI-12): la foto para imprimir la remisión, con la misma visibilidad que el detalle */
        get: operations["traspaso.impreso"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos/{traspaso}/recibir": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["traspaso.recibir"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inventario/traspasos/{traspaso}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["traspaso.cancelar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/two-factor/qr-code": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Genera (o reutiliza, si ya se pidio antes y no se ha confirmado) el
         *     secreto pendiente y la URI otpauth:// -- el frontend renderiza el QR
         */
        get: operations["twoFactor.setup"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/two-factor/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Confirma el codigo generado a partir del secreto pendiente. Si es
         *     valido, activa el 2FA y genera los codigos de recuperacion -- se
         *     devuelven UNA sola vez aqui, nunca se pueden volver a consultar
         */
        post: operations["twoFactor.confirm"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/unidades-medida": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["unidadMedida.index"];
        put?: never;
        post: operations["unidadMedida.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/unidades-medida/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["unidadMedida.update"];
        post?: never;
        delete: operations["unidadMedida.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usuarios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["usuario.index"];
        put?: never;
        post: operations["usuario.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usuarios/{usuario}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["usuario.show"];
        /**
         * La contrasena opcional, el filtro de roles visibles y la guarda del
         *     ultimo admin (DAT-10) viven en ActualizarUsuario
         */
        put: operations["usuario.update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usuarios/{usuario}/desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Soft: nunca DELETE fisico (igual que el resto del catalogo) -- solo
         *     apaga `activo`. Un usuario no puede desactivarse a si mismo, sin
         *     importar el permiso -- se quedaria sin poder volver a entrar a
         *     revertirlo. Esa guarda y la del ultimo admin (DAT-10) viven en
         *     DesactivarUsuario
         */
        patch: operations["usuario.desactivar"];
        trace?: never;
    };
    "/usuarios/{usuario}/desactivar-2fa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Desactiva el 2FA de OTRO usuario -- reemplaza el autoservicio que
         *     tenia TwoFactorController::disable() (eliminado). La ruta ya exige
         *     dos-factor.reciente, que valida el TOTP de quien ejecuta la accion
         *     (el admin autenticado), no el del usuario objetivo -- ver
         *     RequiereDosFactorReciente. El guard de rol de abajo si mira al
         *     objetivo: si su rol exige 2FA (Usuario::requiereDosFactor()), sigue
         *     sin poderse apagar, ahora tampoco por un admin
         */
        post: operations["usuario.desactivarDosFactor"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/clientes/{cliente}/ventas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["venta.porCliente"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["venta.index"];
        put?: never;
        /** Orquestacion: App\Aplicacion\Ventas\RegistrarVenta */
        post: operations["venta.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/cotizar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["venta.cotizar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/reporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["venta.reporte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/reporte/exportar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["venta.exportar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/{venta}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["venta.show"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/{venta}/anular": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["venta.anular"];
        trace?: never;
    };
    "/ventas/suspendidas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ventaSuspendida.index"];
        put?: never;
        post: operations["ventaSuspendida.store"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ventas/suspendidas/{suspendida}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ventaSuspendida.show"];
        put?: never;
        post?: never;
        delete: operations["ventaSuspendida.destroy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** AbonoCuentaResource */
        AbonoCuentaResource: {
            id: string;
            monto: string;
            metodo_pago?: string;
            referencia: string | null;
            /** Format: date-time */
            fecha: string;
        };
        /** AbonoPagarResource */
        AbonoPagarResource: {
            id: string;
            monto: string;
            metodo_pago?: string;
            referencia: string | null;
            /** Format: date-time */
            fecha: string;
        };
        /** AbrirCajaRequest */
        AbrirCajaRequest: {
            monto_apertura: number;
        };
        /**
         * AccionSupervisor
         * @enum {string}
         */
        AccionSupervisor: "ventas.anular" | "ventas.descuento" | "ventas.credito_excedido" | "apartados.cancelar" | "caja.cerrar" | "caja.cerrar_remota" | "caja.abrir_tardia" | "devoluciones.reembolsar" | "caja.movimiento_efectivo";
        /** ActivarLicenciaRequest */
        ActivarLicenciaRequest: {
            codigo: string;
        };
        /** ActualizarConfiguracionRequest */
        ActualizarConfiguracionRequest: {
            cupon_combinable_con_promociones?: boolean;
            tasa_iva_default?: number;
            /** @enum {string} */
            paleta?: "nianva" | "oceano" | "bosque" | "terracota" | "grafito";
            moneda: string;
            margen_descuento_supervisor?: number;
            dias_aviso_caducidad?: number;
            /** @description D18: null apaga el precio sugerido; 100 dividiría entre cero en costo / (1 - margen). */
            margen_objetivo?: number | null;
            /** @description D20: el rango de prefijos de circulación restringida (20 a 29) y cómo se lee el valor. */
            peso_variable_activo?: boolean;
            peso_variable_prefijo_desde?: number;
            peso_variable_prefijo_hasta?: number;
            /** @enum {integer} */
            peso_variable_digitos_plu?: "4" | "5";
            /** @enum {string} */
            peso_variable_valor?: "peso" | "importe";
            /** @description D25: el cajero cierra sin ver el esperado; lo ve quien tenga caja.ver_esperado. */
            cierre_ciego?: boolean;
            umbral_descuadre_supervisor?: number;
            zona_horaria?: string;
            mensaje_ticket?: string | null;
            /** Format: uri */
            logo_url?: string | null;
            mostrar_rfc: boolean;
            mostrar_telefono: boolean;
            mostrar_correo: boolean;
            backup_auto: boolean;
            /** @enum {string} */
            backup_frecuencia: "diario" | "semanal" | "mensual";
            codigo_barras_automatico: boolean;
        };
        /** ActualizarConfiguracionSeguridadRequest */
        ActualizarConfiguracionSeguridadRequest: {
            dias_dispositivo_normal: number;
            dias_dispositivo_admin: number;
            minutos_inactividad: number;
        };
        /** ActualizarCotizacionRequest */
        ActualizarCotizacionRequest: {
            lista_precio_id?: number | null;
            cliente_id?: string | null;
            validez_dias?: number | null;
            descuento?: number | null;
            uso_cfdi?: string | null;
            observaciones?: string | null;
            items: {
                variante_id: number;
                cantidad: number;
                precio_unitario?: number | null;
                descuento?: number | null;
            }[];
        };
        /** AjustarPuntosRequest */
        AjustarPuntosRequest: {
            puntos: number;
            motivo: string;
        };
        /**
         * AltaRapidaProductoRequest
         * @description D4: alta rápida desde el TPV y la compra (D16). Reutiliza las reglas del producto y de la
         *     variante; el costo es obligatorio como en el alta normal (un servicio lo manda en 0, D1). La
         *     existencia en tienda (D17) solo aplica a un inventariable y entra en la sucursal del usuario.
         */
        AltaRapidaProductoRequest: {
            nombre: string;
            /** @enum {string} */
            tipo: "inventariable" | "servicio";
            categoria_id?: number | null;
            precio_venta: number;
            precio_compra: number;
            codigo_barras?: string | null;
            unidad_medida_id?: number | null;
            existencia?: number | null;
        };
        /** AnularGastoRequest */
        AnularGastoRequest: {
            motivo: string;
        };
        /** AnularMovimientoEfectivoRequest */
        AnularMovimientoEfectivoRequest: {
            motivo: string;
        };
        /** AnularVentaRequest */
        AnularVentaRequest: {
            motivo: string;
        };
        /** ApartadoResource */
        ApartadoResource: {
            lista_precio_id: number | null;
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio: string | null;
            /** Format: date-time */
            fecha_creacion: string;
            cliente?: {
                id: string;
                nombre: string;
            } | null;
            total: string;
            total_abonado: string;
            /** @enum {string} */
            estado: "activo" | "completado" | "cancelado";
            /** Format: date-time */
            fecha_vencimiento: string | null;
            /** Format: date-time */
            fecha_completado: string | null;
            /** Format: date-time */
            fecha_cancelado: string | null;
            motivo_cancelacion: string | null;
            venta_id: string | null;
            notas: string | null;
            detalles?: {
                id: string;
                variante_id: number;
                variante: {
                    id: number;
                    nombre: string | null;
                    producto_nombre: string;
                } | null;
                cantidad: string;
                precio_unitario: string;
                subtotal: string;
                /** @description DAT-03: la foto de la línea, nunca el catálogo actual. */
                descuento: string;
                lista_precio_nombre: unknown;
                regla_nombre: unknown;
                tasa_impuesto: string;
                exento: boolean;
                impuesto: string;
                unidad_medida_id: number;
            }[];
            abonos?: {
                id: string;
                monto: string;
                /** Format: date-time */
                fecha: string;
                notas: string | null;
                pagos: {
                    metodo_pago_id: number;
                    nombre: string;
                    monto: string;
                }[];
            }[];
        };
        /** AplicarPerfilGiroRequest */
        AplicarPerfilGiroRequest: {
            /** @enum {string} */
            perfil: "generico" | "abarrotes" | "articulos-limpieza" | "carniceria" | "cremeria" | "dulceria" | "ferreteria" | "mascotas" | "papeleria" | "ropa-calzado";
        };
        /** App.Modules.CuentasCobrar.Http.Requests.RegistrarAbonoRequest */
        "App.Modules.CuentasCobrar.Http.Requests.RegistrarAbonoRequest": {
            monto: number;
            metodo_pago_id: number;
            referencia?: string | null;
        };
        /** AsignarListaPrecioClienteRequest */
        AsignarListaPrecioClienteRequest: {
            cliente_id: string;
        };
        /** AsignarRepartidorRequest */
        AsignarRepartidorRequest: {
            repartidor_id: number;
        };
        /** AtributoResource */
        AtributoResource: {
            id: number;
            nombre: string;
            orden: number;
            valores?: {
                id: number;
                nombre: string;
                orden: number;
            }[];
        };
        /** AuditoriaResource */
        AuditoriaResource: {
            id: number;
            tabla_afectada: string;
            registro_id: number;
            /** @enum {string} */
            accion: "create" | "update" | "delete";
            usuario_id: number | null;
            usuario_nombre: string | null;
            cambios: {
                [key: string]: {
                    antes: unknown;
                    despues: unknown;
                };
            } | null;
            /** Format: date-time */
            fecha: string;
        };
        /** AutorizacionSupervisorResource */
        AutorizacionSupervisorResource: {
            token: string;
            vence_en: string;
        };
        /** AutorizarSupervisorRequest */
        AutorizarSupervisorRequest: {
            supervisor_id: number;
            pin: string;
            accion: components["schemas"]["AccionSupervisor"];
            recurso?: string | null;
            /** @description Cuerpo exacto de la operación a autorizar. */
            datos: {
                [key: string]: unknown;
            };
        };
        /** CajaCierreMetodoResource */
        CajaCierreMetodoResource: {
            metodo_pago_id: number;
            nombre: string;
            total_teorico?: string;
            monto_contado: string;
            diferencia?: string;
        };
        /** CajaRemotaResource */
        CajaRemotaResource: {
            id: string;
            terminal: string;
            fecha_operativa: string;
            metodos: components["schemas"]["MetodoCajaRemotaResource"][];
        };
        /** CajaSaldoResource */
        CajaSaldoResource: {
            metodo_pago_id: number;
            nombre: string;
            total_teorico?: string;
        };
        /** CajaSesionResource */
        CajaSesionResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio: string | null;
            sucursal_id: number;
            usuario_id: number;
            monto_apertura: string;
            total_teorico?: string | null;
            metodos?: components["schemas"]["CajaCierreMetodoResource"][];
            monto_cierre: string | null;
            total_ventas_sistema?: string | null;
            diferencia?: string | null;
            /** Format: date-time */
            fecha_apertura: string;
            /** Format: date-time */
            fecha_cierre: string | null;
            /** @enum {string} */
            estado: "abierta" | "cerrada";
        };
        /** CambiarEstadoOrdenRequest */
        CambiarEstadoOrdenRequest: {
            /** @enum {string} */
            estado: "pendiente" | "en_proceso" | "completada" | "cancelada";
            cantidad_producida?: number;
        };
        /** CambiarEstadoPedidoRequest */
        CambiarEstadoPedidoRequest: {
            /** @enum {string} */
            estado: "pendiente" | "preparando" | "en_camino" | "entregado" | "cancelado";
        };
        /** CambiarEstadoSucursalRequest */
        CambiarEstadoSucursalRequest: {
            activo: boolean;
        };
        /** CambiarPasswordRequest */
        CambiarPasswordRequest: {
            password_actual: string;
            password: string;
            password_confirmation: string;
        };
        /** CancelarApartadoRequest */
        CancelarApartadoRequest: {
            motivo: string;
        };
        /** CapturarConteoRequest */
        CapturarConteoRequest: {
            /** @enum {string} */
            modo: "sumar" | "reemplazar";
            lineas: {
                variante_id: number;
                contado: number;
                lote_id?: string | null;
                lote_codigo?: string | null;
                /** Format: date */
                fecha_caducidad?: string | null;
            }[];
        };
        /** Categoria */
        Categoria: {
            id: number;
            tenant_id: number;
            nombre: string;
            descripcion: string | null;
            activo: boolean;
            /** Format: date-time */
            created_at: string;
        };
        /** CategoriaResource */
        CategoriaResource: {
            id: number;
            nombre: string;
            descripcion: string | null;
            activo: boolean;
        };
        /** CerrarCajaRequest */
        CerrarCajaRequest: {
            conteos: {
                metodo_pago_id: number;
                monto: number;
            }[];
        };
        /** ClienteResource */
        ClienteResource: {
            /** @description DAT-08 (D-2): el cliente nace en la terminal; su identificador público es el ulid. */
            id: string;
            nombre: string;
            documento_fiscal: string | null;
            telefono: string | null;
            correo: string | null;
            direccion: string | null;
            activo: boolean;
            limite_credito: string | null;
            dias_credito: number | null;
            es_sistema: boolean;
            /** Format: date-time */
            fecha_registro: string;
        };
        /** CodigoVentaResource */
        CodigoVentaResource: {
            variante_id: number;
            producto_nombre: string;
            presentacion_id: number | null;
            presentacion_nombre: string | null;
            factor: string;
            stock_actual?: string;
            cantidad?: string;
        };
        /** ConciliarCorteRequest */
        ConciliarCorteRequest: {
            metodo_pago_id: number;
            monto: number;
            nota?: string | null;
        };
        /** ConfiguracionSeguridadResource */
        ConfiguracionSeguridadResource: {
            dias_dispositivo_normal: number;
            dias_dispositivo_admin: number;
            minutos_inactividad: number;
        };
        /** ConfiguracionTenantResource */
        ConfiguracionTenantResource: {
            cupon_combinable_con_promociones: boolean;
            tasa_iva_default: string;
            moneda: string;
            paleta: components["schemas"]["Paleta"];
            margen_descuento_supervisor: string;
            margen_objetivo: string | null;
            umbral_descuadre_supervisor: string;
            zona_horaria: string;
            mensaje_ticket: string | null;
            logo_url: string | null;
            mostrar_rfc: boolean;
            mostrar_telefono: boolean;
            mostrar_correo: boolean;
            backup_auto: boolean;
            /** @enum {string} */
            backup_frecuencia: "diario" | "semanal" | "mensual";
            /** Format: date-time */
            backup_ultimo: string | null;
            codigo_barras_automatico: boolean;
            dias_aviso_caducidad: number;
            peso_variable_activo: boolean;
            peso_variable_prefijo_desde: number;
            peso_variable_prefijo_hasta: number;
            /** @enum {integer} */
            peso_variable_digitos_plu: 4 | 5;
            /** @enum {string} */
            peso_variable_valor: "peso" | "importe";
            cierre_ciego: boolean;
            perfil_giro: string | null;
        };
        /** ConfiguracionTpvResource */
        ConfiguracionTpvResource: {
            /** @enum {string} */
            perfil_operativo: "retail" | "tecnico" | "rapida" | "medida" | "general";
            /** @enum {string} */
            vista_catalogo: "cuadricula" | "lista" | "express";
            /** @enum {string} */
            densidad: "comoda" | "compacta";
            mostrar_imagenes: boolean;
            mostrar_sku: boolean;
            mostrar_existencias: boolean;
            modo_tactil: boolean;
            ancho_carrito: number;
            minutos_bloqueo: number | null;
            /** @enum {string} */
            formato_impresion: "58mm" | "80mm" | "carta";
            impresion_automatica: boolean;
            mostrar_confirmacion: boolean;
            sonidos_activos: boolean;
            metodo_pago_predeterminado_id: number | null;
            atributos_visibles: number[];
            herramientas: ("consulta_precio" | "descuentos" | "devoluciones" | "historial" | "caja" | "bloqueo")[];
            origen: {
                [key: string]: "giro" | "negocio" | "terminal";
            };
        };
        /** ConfirmTwoFactorRequest */
        ConfirmTwoFactorRequest: {
            code: string;
        };
        /** ConsolidadoCajaResource */
        ConsolidadoCajaResource: {
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            fecha_operativa: string;
            documentos: components["schemas"]["DocumentoConsolidadoCajaResource"][];
            total_teorico?: string;
            total_contado: string;
            diferencia?: string;
        };
        /** ConteoInventarioLineaResource */
        ConteoInventarioLineaResource: {
            id: string;
            variante_id: number;
            lote_id: number | null;
            lote_codigo: string | null;
            fecha_caducidad: string | null;
            contado: string;
            existencia_al_capturar?: string;
            cantidad_diferencia?: string;
        };
        /** ConteoInventarioResource */
        ConteoInventarioResource: {
            id: string;
            folio: string;
            /** @enum {string} */
            alcance: "total" | "categoria" | "departamento" | "productos";
            seleccion: number[];
            ciego: boolean;
            /** @enum {string} */
            estado: "borrador" | "aplicado" | "cancelado";
            sucursal_id: number;
            creado_en: string | null;
            aplicado_en: string | null;
            lineas?: components["schemas"]["ConteoInventarioLineaResource"][];
            resumen?: components["schemas"]["ResumenConteoResource"] | null;
        };
        /** ConvertirCotizacionRequest */
        ConvertirCotizacionRequest: {
            metodo_pago_id: number;
        };
        /** CopiarConfiguracionTpvRequest */
        CopiarConfiguracionTpvRequest: {
            terminal_origen_id: number;
        };
        /** CorteCajaResource */
        CorteCajaResource: {
            id: string;
            folio: string | null;
            sucursal_id: number;
            usuario_id: number;
            monto_apertura: string;
            monto_cierre: string | null;
            total_teorico?: string | null;
            total_ventas_sistema?: string | null;
            diferencia?: string | null;
            /** Format: date-time */
            fecha_apertura: string;
            /** Format: date-time */
            fecha_cierre: string | null;
            /** @enum {string} */
            estado: "abierta" | "cerrada";
            metodos?: components["schemas"]["CorteMetodoResource"][];
            terminal: string | null;
            cajero: string | null;
            fecha_operativa: string;
            por_conciliar: boolean;
            /** Format: date-time */
            revisado_en: string | null;
            revisado_por: number | null;
            nota_revision: string | null;
            movimientos?: components["schemas"]["MovimientoLibroCorteResource"][];
            ventas?: components["schemas"]["VentaResource"][];
            gastos?: components["schemas"]["GastoDelCorteResource"][];
            retiros_depositos?: components["schemas"]["MovimientoEfectivoResource"][];
            devoluciones_abonos?: components["schemas"]["MovimientoLibroCorteResource"][];
        };
        /** CorteConsolidadoCajaResource */
        CorteConsolidadoCajaResource: {
            id: string;
            folio: string;
            terminal: string;
            monto_contado: string;
            total_teorico?: string;
            diferencia?: string;
        };
        /** CorteMetodoResource */
        CorteMetodoResource: {
            metodo_pago_id: number;
            nombre: string;
            total_teorico?: string;
            monto_contado: string;
            diferencia?: string;
            tipo: string;
            monto_conciliado: string | null;
            diferencia_conciliada?: string | null;
            conciliado_por: number | null;
            /** Format: date-time */
            conciliado_en: string | null;
            nota_conciliacion: string | null;
        };
        /** CotizacionDetalleResource */
        CotizacionDetalleResource: {
            id: string;
            variante_id: number;
            variante?: {
                id: number;
                nombre: string;
            };
            cantidad: string;
            precio_unitario: string;
            descuento: string;
            subtotal: string;
            /** @description DAT-03: la foto de la línea, nunca el catálogo actual. */
            lista_precio_nombre: string | null;
            regla_nombre: string | null;
            tasa_impuesto: string;
            exento: boolean;
            impuesto: string;
            unidad_medida_id: number;
        };
        /** CotizacionResource */
        CotizacionResource: {
            lista_precio_id: number | null;
            /** @description DAT-08: el identificador público es el ulid; el número visible es numero_cotizacion. */
            id: string;
            numero_cotizacion: string;
            cliente?: {
                id: string;
                nombre: string;
            };
            usuario?: {
                id: number;
                nombre: string;
            };
            total: string;
            descuento: string;
            /** @enum {string} */
            estado: "pendiente" | "convertida" | "vencida" | "anulada";
            validez_dias: number;
            /** Format: date-time */
            fecha_vencimiento: string | null;
            observaciones: string | null;
            uso_cfdi: string | null;
            venta_id: string | null;
            detalles?: components["schemas"]["CotizacionDetalleResource"][];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        /** CotizacionVentaLineaResource */
        CotizacionVentaLineaResource: {
            variante_id: number;
            regla_precio_id: number | null;
            cantidad: string;
            precio_unitario: string;
            descuento_aplicado: string;
            subtotal: string;
            tasa_impuesto: string;
            impuesto: string;
            mayoreo_desde: string | null;
            presentacion_id?: number;
            presentacion_nombre?: string;
            factor?: string;
        };
        /** CotizarVentaRequest */
        CotizarVentaRequest: {
            lista_precio_id?: number | null;
            cliente_id?: string | null;
            items: {
                presentacion_id?: number | null;
                variante_id: number;
                cantidad: number;
            }[];
        };
        /** CrearApartadoRequest */
        CrearApartadoRequest: {
            lista_precio_id?: number | null;
            cliente_id: string;
            items: {
                variante_id: number;
                cantidad: number;
            }[];
            /** Format: date-time */
            fecha_vencimiento?: string | null;
            notas?: string | null;
        };
        /** CrearConteoRequest */
        CrearConteoRequest: {
            /** @enum {string} */
            alcance: "total" | "categoria" | "departamento" | "productos";
            ciego?: boolean;
            sucursal_id?: number | null;
            categoria_id?: number;
            departamento_id?: number;
            producto_ids?: number[];
        };
        /** CrearCotizacionRequest */
        CrearCotizacionRequest: {
            lista_precio_id?: number | null;
            cliente_id?: string | null;
            sucursal_id?: number | null;
            validez_dias?: number | null;
            descuento?: number | null;
            uso_cfdi?: string | null;
            observaciones?: string | null;
            items: {
                variante_id: number;
                cantidad: number;
                precio_unitario?: number | null;
                descuento?: number | null;
            }[];
        };
        /** CrearDevolucionRequest */
        CrearDevolucionRequest: {
            /** @description DAT-08: la venta y sus líneas llegan por el ulid publicado; toDto() las traduce al id. */
            venta_id: string;
            /** @enum {string} */
            tipo: "devolucion" | "cambio";
            items_devueltos: {
                venta_detalle_id?: string | null;
                variante_id: number;
                cantidad: number;
                va_a_merma?: boolean | null;
            }[];
            items_nuevos?: {
                variante_id?: number;
                cantidad?: number;
            }[] | null;
            pagos?: {
                metodo_pago_id?: number;
                monto?: number;
            }[] | null;
            motivo?: string | null;
            /** @enum {string|null} */
            tipo_reembolso?: "efectivo" | "nota_credito" | null;
        };
        /** CrearEmpleadoRequest */
        CrearEmpleadoRequest: {
            usuario_id: number;
            sucursal_id: number;
            salario_base?: number | null;
            /** @enum {string|null} */
            tipo_salario?: "fijo" | "por_hora" | null;
            /** Format: date-time */
            fecha_ingreso?: string | null;
            numero_seguridad_social?: string | null;
        };
        /** CrearGastoRequest */
        CrearGastoRequest: {
            descripcion: string;
            categoria_id?: number;
            monto: number;
        };
        /** CrearInsumoRequest */
        CrearInsumoRequest: {
            nombre: string;
            sku?: string | null;
            unidad_medida_id: number;
            costo?: number | null;
            stock_minimo?: number | null;
        };
        /** CrearInteraccionRequest */
        CrearInteraccionRequest: {
            /** @enum {string} */
            tipo: "llamada" | "email" | "whatsapp" | "nota" | "visita";
            observacion: string;
        };
        /** CrearOrdenProduccionRequest */
        CrearOrdenProduccionRequest: {
            receta_id: number;
            cantidad_programada: number;
            /** Format: date-time */
            fecha_programada?: string | null;
            notas?: string | null;
        };
        /** CrearPedidoRequest */
        CrearPedidoRequest: {
            cliente_id: string;
            sucursal_id?: number | null;
            direccion_entrega?: string | null;
            referencia?: string | null;
            costo_delivery?: number | null;
            tiempo_estimado?: number | null;
            notas?: string | null;
            items?: {
                variante_id?: number;
                cantidad?: number;
                precio_unitario?: number;
            }[] | null;
        };
        /** CrearPlanPagoRequest */
        CrearPlanPagoRequest: {
            numero_cuotas: number;
            tasa_interes?: number | null;
            /** @enum {string|null} */
            periodicidad?: "semanal" | "quincenal" | "mensual" | null;
            /** Format: date-time */
            fecha_inicio?: string | null;
        };
        /** CrearPrestamoRequest */
        CrearPrestamoRequest: {
            proveedor_id?: number | null;
            referencia?: string | null;
            monto: number;
            interes?: number | null;
            /** Format: date-time */
            fecha_prestamo: string;
            /** Format: date-time */
            fecha_vencimiento?: string | null;
            notas?: string | null;
        };
        /** CrearProveedorRequest */
        CrearProveedorRequest: {
            razon_social: string;
            rfc?: string | null;
            telefono?: string | null;
            /** Format: email */
            correo?: string | null;
            direccion?: string | null;
        };
        /** CrearRecetaRequest */
        CrearRecetaRequest: {
            variante_id: number;
            nombre: string;
            rendimiento?: number | null;
            instrucciones?: string | null;
            descripcion?: string | null;
            ingredientes: {
                insumo_id: number;
                cantidad: number;
                unidad_medida_id: number;
            }[];
        };
        /** CrearTransformacionRequest */
        CrearTransformacionRequest: {
            variante_origen_id: number;
            variante_destino_id: number;
            cantidad_origen: number;
            cantidad_destino: number;
            notas?: string | null;
        };
        /** CrearVentaRequest */
        CrearVentaRequest: {
            lista_precio_id?: number | null;
            cliente_id?: string | null;
            items: {
                presentacion_id?: number | null;
                variante_id: number;
                cantidad: number;
            }[];
            venta_suspendida_id?: string | null;
            pagos: {
                metodo_pago_id: number;
                monto: number;
                efectivo_recibido?: number | null;
            }[];
            monto_credito?: number | null;
            cupon_codigo?: string | null;
            descuento_manual?: number | null;
            gift_card_codigo?: string | null;
            /** @description DAT-08: la nota llega por su ulid publicado; toDto() la traduce al id. */
            nota_credito_id?: string | null;
        };
        /** CreditoClienteResource */
        CreditoClienteResource: {
            credito_disponible: string;
            tiene_cuentas_vencidas: boolean;
        };
        /** CrmCampana */
        CrmCampana: {
            id: number;
            tenant_id: number;
            usuario_id: number;
            asunto: string;
            mensaje: string;
            segmento: string | null;
            cliente_ids: unknown[] | null;
            destinatarios: number;
            /** Format: date-time */
            enviado_en: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /** CrmCampanaResource */
        CrmCampanaResource: {
            id: number;
            usuario?: {
                id: number;
                nombre: string;
            };
            asunto: string;
            /** @enum {string|null} */
            segmento: "todos" | "nuevo" | "frecuente" | "vip" | "inactivo" | null;
            destinatarios: number;
            /** Format: date-time */
            enviado_en: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /** CrmInteraccionResource */
        CrmInteraccionResource: {
            id: number;
            /** @description DAT-08 (D-10, cambio mínimo en módulo congelado): el cliente se publica por su ulid. */
            cliente_id: string | null;
            usuario?: {
                id: number;
                nombre: string;
            };
            /** @enum {string} */
            tipo: "llamada" | "email" | "whatsapp" | "nota" | "visita";
            observacion: string;
            /** Format: date-time */
            fecha: string;
        };
        /** CuentaCobrarResource */
        CuentaCobrarResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio?: string;
            venta_id: string | null;
            cliente?: {
                id: string;
                nombre: string;
            };
            monto_total: string;
            saldo_pendiente: string;
            /** Format: date-time */
            fecha_vencimiento: string | null;
            /** @enum {string} */
            estado: "pendiente" | "pagada" | "anulada";
            dias_vencida: number;
            abonos?: components["schemas"]["AbonoCuentaResource"][];
            /** Format: date-time */
            created_at: string;
        };
        /** CuentaPagarResource */
        CuentaPagarResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio?: string;
            compra_id: string | null;
            proveedor?: {
                id: number;
                razon_social: string;
            };
            monto_total: string;
            saldo_pendiente: string;
            /** Format: date-time */
            fecha_vencimiento: string | null;
            /** @enum {string} */
            estado: "pendiente" | "pagada" | "anulada";
            abonos?: components["schemas"]["AbonoPagarResource"][];
            /** Format: date-time */
            created_at: string;
        };
        /** CuponResource */
        CuponResource: {
            id: number;
            codigo: string;
            nombre: string;
            /** @enum {string} */
            tipo: "porcentaje" | "monto_fijo";
            porcentaje: string | null;
            monto: string | null;
            uso_maximo: number | null;
            uso_maximo_por_cliente: number | null;
            /** Format: date-time */
            fecha_inicio: string | null;
            /** Format: date-time */
            fecha_fin: string | null;
            activo: boolean;
        };
        /**
         * DensidadTpv
         * @enum {string}
         */
        DensidadTpv: "comoda" | "compacta";
        /** Departamento */
        Departamento: {
            id: number;
            tenant_id: number;
            nombre: string;
            descripcion: string | null;
            activo: boolean;
            /** Format: date-time */
            created_at: string;
        };
        /** DepartamentoResource */
        DepartamentoResource: {
            id: number;
            nombre: string;
            descripcion: string | null;
            activo: boolean;
        };
        /** DesbloquearSesionRequest */
        DesbloquearSesionRequest: {
            pin: string;
        };
        /** DevolucionResource */
        DevolucionResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio: string | null;
            /** Format: date-time */
            fecha: string;
            /** @enum {string} */
            tipo: "devolucion" | "cambio";
            venta?: {
                id: string;
                folio: string | null;
                cliente_nombre: string;
            } | null;
            venta_sombra_id: string | null;
            venta_sombra_folio: string | null;
            monto_devolucion: string;
            monto_cambio: string;
            diferencia: string;
            motivo: string | null;
            /** @enum {string} */
            tipo_reembolso: "efectivo" | "nota_credito";
            /** @description Devoluciones es base y NotasCredito extensión (ARQ-03): sin relación, se lee el ulid por tabla. */
            nota_credito_id: string | null;
            items?: {
                id: string;
                /** @enum {string} */
                tipo: "devuelto" | "nuevo";
                variante_id: number;
                variante: {
                    id: number;
                    nombre: string | null;
                    producto_nombre: string;
                } | null;
                cantidad: string;
                precio_unitario: string;
                subtotal: string;
                /** @description DAT-03: la foto de la línea, nunca el catálogo actual. */
                descuento: string;
                lista_precio_nombre: unknown;
                regla_nombre: unknown;
                tasa_impuesto: string;
                exento: boolean;
                impuesto: string;
                unidad_medida_id: number;
                va_a_merma: boolean;
            }[];
            pagos?: {
                metodo_pago_id: number;
                nombre: string;
                monto: string;
            }[];
        };
        /** DocumentoConsolidadoCajaResource */
        DocumentoConsolidadoCajaResource: {
            id: string;
            original_id: string | null;
            supervisor_apertura: string | null;
            fecha_cierre: string;
            total_contado: string;
            total_teorico?: string;
            diferencia?: string;
            cortes: components["schemas"]["CorteConsolidadoCajaResource"][];
        };
        /** ElegirTerminalRequest */
        ElegirTerminalRequest: {
            terminal_id: number;
        };
        /** EmitirGiftCardRequest */
        EmitirGiftCardRequest: {
            cliente_id?: string | null;
            monto: number;
            /** Format: date-time */
            fecha_expiracion?: string | null;
        };
        /** EmpleadoResource */
        EmpleadoResource: {
            id: number;
            usuario_id: number;
            usuario?: {
                id: number;
                nombre: string;
            };
            sucursal_id: number;
            salario_base: string;
            /** @enum {string} */
            tipo_salario: "fijo" | "por_hora";
            numero_seguridad_social: string | null;
            /** Format: date-time */
            fecha_ingreso: string | null;
            activo: boolean;
        };
        /** EnviarCampanaRequest */
        EnviarCampanaRequest: {
            /** @enum {string|null} */
            segmento?: "todos" | "nuevo" | "frecuente" | "vip" | "inactivo" | null;
            cliente_ids?: string[] | null;
            asunto: string;
            mensaje: string;
        };
        /** EnviarTraspasoRequest */
        EnviarTraspasoRequest: {
            sucursal_id?: number | null;
            sucursal_destino_id: number;
            lineas: {
                variante_id: number;
                cantidad: number;
            }[];
        };
        /** FechaConsolidadoCajaRequest */
        FechaConsolidadoCajaRequest: {
            /** Format: date */
            fecha_operativa: string;
        };
        /**
         * FormatoImpresionTpv
         * @enum {string}
         */
        FormatoImpresionTpv: "58mm" | "80mm" | "carta";
        /** GastoCategoriaResource */
        GastoCategoriaResource: {
            id: number;
            nombre: string;
            activo: boolean;
            es_sistema: boolean;
            orden: number;
        };
        /** GastoDelCorteResource */
        GastoDelCorteResource: {
            id: string;
            descripcion: string;
            categoria_nombre: string;
            monto: string;
            estado: string;
        };
        /** GastoResource */
        GastoResource: {
            /** @description DAT-08: el identificador público es el ulid. */
            id: string;
            descripcion: string;
            monto: string;
            /** Format: date-time */
            fecha: string;
            caja_sesion_id: string;
            sucursal_id: number;
            usuario_id: number;
            categoria_id: number;
            categoria_nombre: string;
            /** @enum {string} */
            estado: "activo" | "anulado";
            anulado_por: number | null;
            /** Format: date-time */
            anulado_en: string | null;
            motivo_anulacion: string | null;
        };
        /** GenerarNominaRequest */
        GenerarNominaRequest: {
            sucursal_id?: number | null;
            /** Format: date-time */
            periodo_inicio: string;
            /** Format: date-time */
            periodo_fin: string;
        };
        /** GiftCardResource */
        GiftCardResource: {
            /** @description DAT-08: el identificador público es el ulid; el número visible es `codigo`. */
            id: string;
            cliente?: {
                id: number;
                nombre: string;
            } | null;
            codigo: string;
            saldo_inicial: string;
            saldo_actual: string;
            /** Format: date-time */
            fecha_expiracion: string | null;
            recargas?: {
                id: string;
                monto: string;
                usuario: {
                    id: number;
                    nombre: string;
                } | null;
                /** Format: date-time */
                fecha: string;
            }[];
            /** @enum {string} */
            estado: "activa" | "usada" | "expirada" | "cancelada";
            /** Format: date-time */
            created_at: string;
        };
        /** GiftCardSaldoResource */
        GiftCardSaldoResource: {
            saldo: string;
            estado: string;
            fecha_vencimiento: string | null;
            utilizable: boolean;
        };
        /** GuardarAtributoRequest */
        GuardarAtributoRequest: {
            nombre: string;
            orden?: number | null;
        };
        /**
         * GuardarAtributoValorRequest
         * @description Alta (con {atributo} en la ruta) y edicion (con {valor}) de un valor de atributo.
         */
        GuardarAtributoValorRequest: {
            /** @description En la API el texto del valor es `nombre`; en la tabla, `valor`. */
            nombre: string;
            orden?: number | null;
        };
        /** GuardarCategoriaRequest */
        GuardarCategoriaRequest: {
            nombre: string;
            descripcion?: string | null;
        };
        /** GuardarClienteRequest */
        GuardarClienteRequest: {
            nombre: string;
            documento_fiscal?: string | null;
            telefono?: string | null;
            /** Format: email */
            correo?: string | null;
            direccion?: string | null;
            limite_credito?: number | null;
            dias_credito?: number | null;
        };
        /** GuardarConfiguracionTpvRequest */
        GuardarConfiguracionTpvRequest: {
            minutos_bloqueo?: number | null;
            ancho_carrito?: number;
            metodo_pago_predeterminado_id?: number | null;
            atributos_visibles?: number[];
            herramientas?: components["schemas"]["HerramientaTpv"][];
            perfil_operativo?: components["schemas"]["PerfilOperativoTpv"];
            vista_catalogo?: components["schemas"]["VistaCatalogoTpv"];
            densidad?: components["schemas"]["DensidadTpv"];
            formato_impresion?: components["schemas"]["FormatoImpresionTpv"];
            mostrar_imagenes?: boolean;
            mostrar_sku?: boolean;
            mostrar_existencias?: boolean;
            modo_tactil?: boolean;
            impresion_automatica?: boolean;
            mostrar_confirmacion?: boolean;
            sonidos_activos?: boolean;
        };
        /** GuardarConfiguracionTpvTerminalRequest */
        GuardarConfiguracionTpvTerminalRequest: {
            minutos_bloqueo?: number | null;
            ancho_carrito?: number | null;
            metodo_pago_predeterminado_id?: number | null;
            atributos_visibles?: number[] | null;
            herramientas?: components["schemas"]["HerramientaTpv"][] | null;
            perfil_operativo?: components["schemas"]["PerfilOperativoTpv"] | null;
            vista_catalogo?: components["schemas"]["VistaCatalogoTpv"] | null;
            densidad?: components["schemas"]["DensidadTpv"] | null;
            formato_impresion?: components["schemas"]["FormatoImpresionTpv"] | null;
            mostrar_imagenes?: boolean | null;
            mostrar_sku?: boolean | null;
            mostrar_existencias?: boolean | null;
            modo_tactil?: boolean | null;
            impresion_automatica?: boolean | null;
            mostrar_confirmacion?: boolean | null;
            sonidos_activos?: boolean | null;
        };
        /** GuardarCuponRequest */
        GuardarCuponRequest: {
            codigo: string;
            nombre: string;
            /** @enum {string} */
            tipo: "porcentaje" | "monto_fijo";
            porcentaje?: number | null;
            monto?: number | null;
            uso_maximo?: number | null;
            uso_maximo_por_cliente?: number | null;
            /** Format: date-time */
            fecha_inicio?: string | null;
            /** Format: date-time */
            fecha_fin?: string | null;
        };
        /** GuardarDepartamentoRequest */
        GuardarDepartamentoRequest: {
            nombre: string;
            descripcion?: string | null;
        };
        /** GuardarEscalonesRequest */
        GuardarEscalonesRequest: {
            escalones: {
                cantidad_minima: number;
                precio: number;
            }[];
        };
        /** GuardarGastoCategoriaRequest */
        GuardarGastoCategoriaRequest: {
            nombre: string;
            activo: boolean;
            orden: number;
        };
        /** GuardarImagenProductoRequest */
        GuardarImagenProductoRequest: {
            /**
             * Format: binary
             * @description Maximum file size: 2048 kilobytes.
             */
            imagen: string;
        };
        /** GuardarInsumoStockRequest */
        GuardarInsumoStockRequest: {
            sucursal_id?: number | null;
            cantidad: number;
            lote?: string | null;
            /** Format: date-time */
            fecha_vencimiento?: string | null;
        };
        /** GuardarListaPrecioItemRequest */
        GuardarListaPrecioItemRequest: {
            producto_id?: number | null;
            variante_id?: number | null;
            precio: number;
        };
        /** GuardarListaPrecioRequest */
        GuardarListaPrecioRequest: {
            nombre: string;
            activo?: boolean;
        };
        /** GuardarMetodoPagoRequest */
        GuardarMetodoPagoRequest: {
            nombre: string;
            /** @enum {string} */
            tipo: "efectivo" | "tarjeta" | "transferencia" | "digital" | "otro";
            incluir_en_financiero: boolean;
        };
        /** GuardarMotivoAjusteRequest */
        GuardarMotivoAjusteRequest: {
            nombre: string;
            /** @enum {string} */
            tipo: "ajuste" | "merma";
            /** @description Reactivar un motivo inactivo es editarlo con activo=true, como en los demás maestros. */
            activo?: boolean;
        };
        /** GuardarPinSesionRequest */
        GuardarPinSesionRequest: {
            pin: string;
            password_actual: string;
        };
        /** GuardarPresentacionRequest */
        GuardarPresentacionRequest: {
            nombre: string;
            factor: number;
            codigo_barras?: string | null;
            precio_venta?: number | null;
        };
        /** GuardarProductoVarianteRequest */
        GuardarProductoVarianteRequest: {
            precio_venta?: number | null;
            costo?: number | null;
            generar_codigo_barras?: boolean;
            codigo_barras?: string | null;
            /**
             * @description D21: número de 1 a 5 dígitos sin ceros a la izquierda; la etiqueta de báscula lo
             *     rellena con ceros según los dígitos configurados.
             */
            plu?: string | null;
            /**
             * @description D5: la unidad decide si la variante acepta decimales (es_granel). Global o del
             *     tenant, y activa; null es pieza.
             */
            unidad_medida_id?: number | null;
            /**
             * @description ARQ-07: ids de atributo_valores, a lo mas uno por atributo. Si llega, reemplaza los
             *     valores de la variante; si no llega, se conservan.
             */
            valores?: number[];
        };
        /** GuardarReglaPrecioRequest */
        GuardarReglaPrecioRequest: {
            prioridad?: number;
            combinable?: boolean;
            nombre: string;
            /** @enum {string} */
            tipo: "porcentaje" | "monto_fijo" | "nxm" | "bundle";
            porcentaje?: number | null;
            monto?: number | null;
            cantidad_compra?: number | null;
            cantidad_paga?: number | null;
            precio_bundle?: number | null;
            /** @enum {string} */
            aplica_a: "todo" | "categoria" | "producto" | "variante";
            categoria_id?: number | null;
            producto_id?: number | null;
            variante_id?: number | null;
            /** Format: date-time */
            fecha_inicio?: string | null;
            /** Format: date-time */
            fecha_fin?: string | null;
        };
        /** GuardarRolRequest */
        GuardarRolRequest: {
            nombre: string;
            descripcion?: string | null;
            permisos?: number[] | null;
        };
        /** GuardarSucursalRequest */
        GuardarSucursalRequest: {
            nombre: string;
            direccion?: string | null;
            telefono?: string | null;
        };
        /** GuardarTerminalRequest */
        GuardarTerminalRequest: {
            activo?: boolean;
            nombre: string;
            sucursal_id: number;
        };
        /** GuardarUnidadMedidaRequest */
        GuardarUnidadMedidaRequest: {
            nombre: string;
            abreviatura: string;
            /** @enum {string} */
            tipo: "entero" | "fraccionario";
        };
        /**
         * HerramientaTpv
         * @enum {string}
         */
        HerramientaTpv: "consulta_precio" | "descuentos" | "devoluciones" | "historial" | "caja" | "bloqueo";
        /** ImportacionCatalogoResource */
        ImportacionCatalogoResource: {
            id: string;
            estado: string;
            vence_en: string | null;
            resumen: {
                crear: number;
                actualizar: number;
                omitir: number;
                variantes: {
                    crear: number;
                    actualizar: number;
                    omitir: number;
                };
                categorias: string[];
                departamentos: string[];
                avisos: {
                    fila: number;
                    columna: string;
                    mensaje: string;
                }[];
            };
            errores: {
                fila: number;
                columna: string;
                mensaje: string;
            }[];
        };
        /** ImpresoAbonoResource */
        ImpresoAbonoResource: {
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                logo_url: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            lineas: Record<string, never>[];
            totales: {
                abono: string;
                saldo_anterior: string;
                saldo_nuevo: string;
            };
            pagos: components["schemas"]["PagoImpresoResource"][];
            pie: {
                mensaje_ticket: string | null;
            };
        };
        /** ImpresoCorteResource */
        ImpresoCorteResource: {
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                logo_url: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            lineas: components["schemas"]["CajaCierreMetodoResource"][];
            totales: {
                /** @description D25: con el cierre ciego el impreso solo trae lo declarado. */
                total_retiros?: string;
                total_depositos?: string;
                total_teorico?: string | null;
                monto_contado: string | null;
                diferencia?: string | null;
            };
            pagos: Record<string, never>[];
            pie: {
                mensaje_ticket: string | null;
            };
        };
        /** ImpresoMovimientoEfectivoResource */
        ImpresoMovimientoEfectivoResource: {
            id: string;
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                logo_url: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            /** @enum {string} */
            tipo: "retiro" | "deposito";
            monto: string;
            motivo: string;
            /** @enum {string} */
            estado: "activo" | "anulado";
        };
        /** ImpresoTraspasoResource */
        ImpresoTraspasoResource: {
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                logo_url: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            traspaso: components["schemas"]["TraspasoResource"];
            pie: {
                mensaje_ticket: string | null;
            };
        };
        /** ImpresoVentaLineaResource */
        ImpresoVentaLineaResource: {
            id: string;
            variante_id: number;
            variante: {
                id: number;
                nombre: string | null;
                producto_nombre: string;
            } | null;
            cantidad: string;
            precio_unitario: string;
            descuento_aplicado: string;
            subtotal: string;
            importe_efectivo: string;
            /** @description DAT-03: la foto de la línea, nunca el catálogo actual. */
            lista_precio_nombre: string | null;
            regla_nombre: string | null;
            tasa_impuesto: string;
            exento: boolean;
            impuesto: string;
            unidad_medida_id: number;
            presentacion_id?: number | null;
            presentacion_nombre?: string;
            factor?: string;
            mayoreo_desde: string | null;
            unidad_medida_nombre: string | null;
        };
        /** ImpresoVentaResource */
        ImpresoVentaResource: {
            encabezado: {
                empresa: string;
                rfc: string | null;
                telefono: string | null;
                logo_url: string | null;
                sucursal: string;
                folio: string | null;
                fecha: string | null;
                usuario: string | null;
            };
            lineas: components["schemas"]["ImpresoVentaLineaResource"][];
            totales: {
                total: string;
                descuento_cupon: string;
                descuento_manual: string;
                abono_previo: string;
            };
            pagos: components["schemas"]["PagoImpresoResource"][];
            credito: {
                monto_credito: string;
                saldo_pendiente: string;
                fecha_vencimiento: string | null;
            } | null;
            pie: {
                mensaje_ticket: string | null;
            };
        };
        /** InsumoResource */
        InsumoResource: {
            id: number;
            nombre: string;
            sku: string | null;
            unidad_medida_id: number;
            costo: string;
            stock_minimo: string | null;
            activo: boolean;
        };
        /** InsumoStock */
        InsumoStock: {
            id: number;
            insumo_id: number;
            sucursal_id: number;
            cantidad: string;
            lote: string | null;
            /** Format: date-time */
            fecha_vencimiento: string | null;
            /** Format: date-time */
            updated_at: string;
        };
        /** InventarioLoteResource */
        InventarioLoteResource: {
            /** @enum {string} */
            estado_caducidad: "caducado" | "por_caducar" | "vigente";
            id: string;
            codigo: string | null;
            fecha_caducidad: string | null;
            caducidad_precision: string | null;
            cantidad: string;
            sucursal_id: number;
            variante_id: number;
            producto_id: number | null;
            producto_nombre: string | null;
        };
        /** LicenciaLocalResource */
        LicenciaLocalResource: {
            /** @enum {string} */
            estado: "activa" | "vencida" | "revocada" | "prueba";
            /** @enum {string} */
            tipo: "saas" | "pago_unico" | "anual" | "demo";
            /** Format: date-time */
            fecha_expiracion: string | null;
            /** Format: date-time */
            ultima_validacion: string | null;
            /** Format: date-time */
            ultimo_contacto: string | null;
            soporte_hasta: string | null;
            /** @enum {string} */
            modo_operativo: "operativa" | "solo_lectura";
            motivo: string | null;
            dias_desde_ultima_validacion: number | null;
            en_periodo_gracia: boolean;
        };
        /** ListaPrecioClienteResource */
        ListaPrecioClienteResource: {
            id: number;
            cliente_id: string;
        };
        /** ListaPrecioItemResource */
        ListaPrecioItemResource: {
            id: number;
            producto_id: number | null;
            variante_id: number | null;
            precio: string;
        };
        /** ListaPrecioResource */
        ListaPrecioResource: {
            id: number;
            nombre: string;
            activo: boolean;
            items?: components["schemas"]["ListaPrecioItemResource"][];
            clientes?: components["schemas"]["ListaPrecioClienteResource"][];
        };
        /** LoteEnviadoResource */
        LoteEnviadoResource: {
            codigo: string | null;
            fecha_caducidad: string | null;
            cantidad: string;
        };
        /** LoyaltyTransaccion */
        LoyaltyTransaccion: {
            id: number;
            tenant_id: number;
            cliente_id: number;
            tipo: string;
            puntos: number;
            referencia_tabla: string | null;
            referencia_id: number | null;
            /** Format: date-time */
            expira_en: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /** MetodoCajaRemotaResource */
        MetodoCajaRemotaResource: {
            metodo_pago_id: number;
            nombre: string;
        };
        /** MetodoPagoResource */
        MetodoPagoResource: {
            id: number;
            nombre: string;
            /** @enum {string} */
            tipo: "efectivo" | "tarjeta" | "transferencia" | "digital" | "otro";
            incluir_en_financiero: boolean;
            activo: boolean;
            /**
             * @description El frontend usa esto para bloquear editar/desactivar en las
             *     filas del catalogo global sembrado (Efectivo/Tarjeta/
             *     Transferencia) -- ver MetodoPagoController::rechazarSiEsGlobal().
             */
            es_global: boolean;
        };
        /** MotivoAjusteResource */
        MotivoAjusteResource: {
            id: number;
            nombre: string;
            /** @enum {string} */
            tipo: "ajuste" | "merma";
            activo: boolean;
        };
        /** MovimientoEfectivoResource */
        MovimientoEfectivoResource: {
            id: string;
            folio: string;
            /** @enum {string} */
            tipo: "retiro" | "deposito";
            monto: string;
            motivo: string;
            /** @enum {string} */
            estado: "activo" | "anulado";
            fecha: string | null;
            usuario_id: number;
            supervisor_id: number | null;
            anulado_por: number | null;
            anulado_en: string | null;
            motivo_anulacion: string | null;
            impreso?: components["schemas"]["ImpresoMovimientoEfectivoResource"];
        };
        /** MovimientoInventarioResource */
        MovimientoInventarioResource: {
            id: number;
            cantidad: string;
            stock_antes: string;
            stock_despues: string;
        };
        /** MovimientoLibroCorteResource */
        MovimientoLibroCorteResource: {
            id: string;
            tipo: string;
            metodo_pago_id: number;
            monto: string;
            saldo_antes: string;
            saldo_despues: string;
            /** Format: date-time */
            fecha: string;
        };
        /** NominaDetalleResource */
        NominaDetalleResource: {
            id: number;
            empleado?: {
                id: number;
                usuario: {
                    id: number;
                    nombre: string;
                } | null;
            };
            dias_trabajados: number;
            percepciones: string;
            deducciones: string;
            neto: string;
        };
        /** NominaResource */
        NominaResource: {
            id: number;
            /** Format: date-time */
            periodo_inicio: string;
            /** Format: date-time */
            periodo_fin: string;
            total_percepciones: string;
            total_deducciones: string;
            total_neto: string;
            /** @enum {string} */
            estado: "calculada" | "pagada" | "cancelada";
            /** Format: date-time */
            fecha_pago: string | null;
            detalles?: components["schemas"]["NominaDetalleResource"][];
        };
        /** NotaCreditoResource */
        NotaCreditoResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio?: string;
            cliente?: {
                id: string;
                nombre: string;
            };
            devolucion_id: string | null;
            monto_original: string;
            saldo_disponible: string;
            /** Format: date-time */
            fecha_expiracion: string | null;
            /** @enum {string} */
            estado: "activa" | "usada_parcial" | "usada_total" | "expirada" | "cancelada";
            /** @description Campos explicitos (ARQ-12b): el modelo crudo no documentaba la venta que carga show(). */
            usos?: {
                id: string;
                venta_id: string | null;
                monto_usado: string;
                created_at: string;
                venta: {
                    id: string;
                    folio: string | null;
                    fecha: string;
                    total: string;
                } | null;
            }[];
            /** Format: date-time */
            created_at: string;
        };
        /** OrdenProduccionResource */
        OrdenProduccionResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio: string | null;
            receta?: {
                id: number;
                nombre: string;
            };
            cantidad_programada: string;
            cantidad_producida: string | null;
            /** @enum {string} */
            estado: "pendiente" | "en_proceso" | "completada" | "cancelada";
            notas: string | null;
            /** Format: date-time */
            fecha_programada: string | null;
            /** Format: date-time */
            fecha_completada: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /**
         * OrdenarMetodosPagoRequest
         * @description D27: la lista completa, en el orden del cobro. Admite los métodos globales y los del
         *     negocio; los que no vienen quedan al final, por nombre.
         */
        OrdenarMetodosPagoRequest: {
            metodos: number[];
        };
        /** PagarCuotaRequest */
        PagarCuotaRequest: {
            /** @description DAT-08: la cuota llega por su ulid publicado; toDto() la traduce al id. */
            cuota_id: string;
            monto?: number | null;
        };
        /** PagoImpresoResource */
        PagoImpresoResource: {
            metodo_pago_id: number;
            nombre: string | null;
            monto: string;
        };
        /**
         * Paleta
         * @enum {string}
         */
        Paleta: "nianva" | "oceano" | "bosque" | "terracota" | "grafito";
        /** PedidoItemResource */
        PedidoItemResource: {
            id: number;
            variante_id: number;
            cantidad: string;
            precio_unitario: string;
            subtotal: string;
        };
        /** PedidoResource */
        PedidoResource: {
            id: number;
            numero_pedido: string;
            cliente?: {
                id: string;
                nombre: string;
            };
            repartidor?: {
                id: number;
                nombre: string;
            };
            referencia: string | null;
            direccion_entrega: string | null;
            costo_delivery: string;
            /** @enum {string} */
            estado: "pendiente" | "preparando" | "en_camino" | "entregado" | "cancelado";
            tiempo_estimado: number | null;
            notas: string | null;
            /** Format: date-time */
            fecha_entrega: string | null;
            items?: components["schemas"]["PedidoItemResource"][];
            /** Format: date-time */
            created_at: string;
        };
        /** PerfilGiroResource */
        PerfilGiroResource: {
            clave: string;
            nombre: string;
            atributos: {
                nombre: string;
                valores: string[];
            }[];
            unidades: string[];
            categorias: string[];
            modulos_sugeridos: string[];
            avisos: string[];
        };
        /**
         * PerfilOperativoTpv
         * @enum {string}
         */
        PerfilOperativoTpv: "retail" | "tecnico" | "rapida" | "medida" | "general";
        /** Permiso */
        Permiso: {
            id: number;
            modulo: string;
            accion: string;
            nombre: string;
            descripcion: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /** PlanPagoResource */
        PlanPagoResource: {
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio?: string;
            cliente?: {
                id: string;
                nombre: string;
            };
            venta_id: string | null;
            concepto: string;
            monto_total: string;
            interes_total: string;
            tasa_interes: string | null;
            numero_cuotas: number;
            /** @enum {string} */
            periodicidad: "semanal" | "quincenal" | "mensual";
            /** Format: date-time */
            fecha_inicio: string;
            /** @description Campos explicitos (ARQ-12b): el modelo crudo no documentaba el estado como enum. */
            cuotas?: {
                /** @description DAT-08: ulid de la cuota; pagar-cuota la recibe en cuota_id. */
                id: string;
                numero_cuota: number;
                monto: string;
                monto_capital: string;
                monto_interes: string;
                /** Format: date-time */
                fecha_vencimiento: string;
                /** Format: date-time */
                fecha_pago: string | null;
                /** @enum {string} */
                estado: "pendiente" | "pagada" | "vencida";
            }[];
            /** Format: date-time */
            created_at: string;
        };
        /** PrecioEscalonResource */
        PrecioEscalonResource: {
            cantidad_minima: string;
            precio: string;
        };
        /** PresentacionResource */
        PresentacionResource: {
            id: number;
            variante_id: number;
            nombre: string;
            factor: string;
            codigo_barras: string | null;
            precio_venta: string | null;
            precio_con_iva?: string;
        };
        /** PrestamoPago */
        PrestamoPago: {
            id: number;
            prestamo_id: number;
            caja_sesion_id: number | null;
            monto: string;
            /** Format: date-time */
            fecha: string;
            notas: string | null;
        };
        /** PrestamoResource */
        PrestamoResource: {
            id: number;
            proveedor_id: number | null;
            referencia: string | null;
            monto: string;
            interes: string;
            monto_a_pagar: string;
            saldo_pendiente: string;
            /** Format: date-time */
            fecha_prestamo: string;
            /** Format: date-time */
            fecha_vencimiento: string | null;
            /** @enum {string} */
            estado: "activo" | "pagado" | "cancelado";
            notas: string | null;
            pagos?: components["schemas"]["PrestamoPago"][];
        };
        /** ProductoRapidoResource */
        ProductoRapidoResource: {
            id: number;
            variante_id: number;
            nombre: string;
            /** @enum {string} */
            tipo: "inventariable" | "servicio";
            codigo_barras: string | null;
            precio_venta: string;
            existencia: string | null;
        };
        /** ProductoResource */
        ProductoResource: {
            id: number;
            nombre: string;
            /** @enum {string} */
            tipo: "inventariable" | "servicio";
            descripcion: string | null;
            categoria?: {
                id: number;
                nombre: string;
            } | null;
            departamento?: {
                id: number;
                nombre: string;
            } | null;
            precio_compra: string;
            precio_venta: string;
            tasa_iva: string | null;
            exento_iva: boolean;
            imagen_url: string | null;
            no_resurtible: boolean;
            sin_descuento: boolean;
            activo: boolean;
            maneja_lotes: boolean;
            dias_aviso_caducidad: number | null;
            /**
             * @description Solo presente en index() (via selectSub) -- show() no lo
             *     necesita, ahi se ven las variantes con su stock por sucursal
             *     directamente. Se consulta getAttributes() (no el atributo)
             *     para no disparar MissingAttributeException cuando la consulta
             *     no selecciono stock_total.
             */
            stock_total?: string;
            variantes?: components["schemas"]["ProductoVarianteResource"][];
        };
        /** ProductoVarianteResource */
        ProductoVarianteResource: {
            id: number;
            producto_id: number;
            codigo_barras: string | null;
            plu: string | null;
            /** @description D5: null es pieza; la unidad decide si acepta cantidades con decimales. */
            unidad_medida_id: number | null;
            precio_venta: string | null;
            costo: string | null;
            activo: boolean;
            /** @description ARQ-07: con los valores de atributo cargados, el nombre armado y cada valor. */
            nombre?: string | null;
            atributos?: {
                atributo_id: number;
                atributo: string;
                valor_id: number;
                valor_nombre: string;
            }[];
            /**
             * @description Solo las filas que YA existen en inventario_stock -- una
             *     sucursal sin movimientos registrados todavia simplemente no
             *     aparece, no se sintetiza una fila en cero (ver
             *     InventarioService::registrarMovimiento(), la unica escritura
             *     real de esta tabla).
             */
            stock?: {
                sucursal_id: number;
                sucursal_nombre: string;
                stock_actual: string;
                stock_minimo: string;
            }[];
            /**
             * @description Resuelto server-side para la sucursal del usuario que pide el
             *     recurso -- a diferencia de `stock` (todas las sucursales, para
             *     la pantalla de Inventario), esto es lo unico que necesita el
             *     TPV/Apartados para validar la cantidad en vivo antes de
             *     someter (ver LineasProductoComponent). 0 si no hay fila
             *     todavia, nunca null, para que el frontend no tenga que
             *     distinguir "sin stock" de "sin dato".
             */
            stock_actual?: string;
        };
        /** ProveedorResource */
        ProveedorResource: {
            id: number;
            razon_social: string;
            rfc: string | null;
            telefono: string | null;
            correo: string | null;
            activo: boolean;
        };
        /** RecargarGiftCardRequest */
        RecargarGiftCardRequest: {
            monto: number;
            pagos: {
                metodo_pago_id: number;
                monto: number;
            }[];
        };
        /** RecetaIngrediente */
        RecetaIngrediente: {
            id: number;
            receta_id: number;
            insumo_id: number;
            cantidad: string;
            unidad_medida_id: number;
        };
        /** RecetaResource */
        RecetaResource: {
            id: number;
            variante_id: number;
            nombre: string;
            descripcion: string | null;
            instrucciones: string | null;
            rendimiento: string;
            ingredientes?: components["schemas"]["RecetaIngrediente"][];
        };
        /** RecibirTraspasoRequest */
        RecibirTraspasoRequest: {
            lineas: {
                variante_id: number;
                cantidad: number;
            }[];
        };
        /** RegistrarAbonoRequest */
        RegistrarAbonoRequest: {
            monto: number;
            pagos: {
                metodo_pago_id: number;
                monto: number;
            }[];
            notas?: string | null;
        };
        /** RegistrarCompraRequest */
        RegistrarCompraRequest: {
            proveedor_id: number;
            numero_comprobante?: string | null;
            items: {
                variante_id: number;
                cantidad: number;
                lote_codigo?: string | null;
                /** Format: date */
                fecha_caducidad?: string | null;
                precio_compra: number;
            }[];
        };
        /** RegistrarMovimientoEfectivoRequest */
        RegistrarMovimientoEfectivoRequest: {
            /** @enum {string} */
            tipo: "retiro" | "deposito";
            monto: number;
            motivo: string;
        };
        /** RegistrarMovimientoRequest */
        RegistrarMovimientoRequest: {
            variante_id: number;
            sucursal_id?: number | null;
            /** @enum {string} */
            tipo: "entrada" | "salida";
            cantidad: number;
            /**
             * @description D28: el motivo sale del catálogo y de él se deriva ajuste o merma. `motivo` suelto
             *     sigue aceptándose por compatibilidad con los clientes que aún lo mandan, sin foto en el
             *     kardex; los dos a la vez se rechazan.
             */
            motivo_ajuste_id?: number;
            /** @enum {string} */
            motivo?: "ajuste" | "merma";
            lote_id?: string | null;
            lote_codigo?: string | null;
            /** Format: date */
            fecha_caducidad?: string | null;
        };
        /** RegistrarPagoPrestamoRequest */
        RegistrarPagoPrestamoRequest: {
            monto: number;
            /** @description DAT-08 (D-10, cambio mínimo en módulo congelado): la sesión de caja llega por su ulid. */
            caja_sesion_id?: string | null;
            notas?: string | null;
        };
        /** RegistrarPagoRequest */
        RegistrarPagoRequest: {
            monto: number;
            metodo_pago_id: number;
            referencia?: string | null;
        };
        /** ReglaPrecioResource */
        ReglaPrecioResource: {
            id: number;
            nombre: string;
            prioridad: number;
            combinable: boolean;
            /** @enum {string} */
            tipo: "porcentaje" | "monto_fijo" | "nxm" | "bundle";
            porcentaje: string | null;
            monto: string | null;
            cantidad_compra: string | null;
            cantidad_paga: string | null;
            precio_bundle: string | null;
            /** @enum {string} */
            aplica_a: "todo" | "categoria" | "producto" | "variante";
            /**
             * @description El nombre de la entidad especifica, no solo el nivel -- ver
             *     el requisito de la columna "a que aplica" en la lista.
             */
            categoria?: {
                id: number;
                nombre: string;
            } | null;
            producto?: {
                id: number;
                nombre: string;
            } | null;
            variante?: {
                id: number;
                nombre: string | null;
                producto_nombre: string;
            } | null;
            /** Format: date-time */
            fecha_inicio: string | null;
            /** Format: date-time */
            fecha_fin: string | null;
            activo: boolean;
        };
        /** ResumenConteoResource */
        ResumenConteoResource: {
            cantidad_sobrante: string;
            cantidad_faltante: string;
            cantidad_neta: string;
            valor_sobrante: string;
            valor_faltante: string;
            valor_neto: string;
        };
        /** RevisarCorteRequest */
        RevisarCorteRequest: {
            nota: string;
        };
        /** RevisionConteoLineaResource */
        RevisionConteoLineaResource: {
            id: string;
            cantidad_diferencia: string;
            valor: string;
        };
        /** RevisionConteoResource */
        RevisionConteoResource: {
            productos_no_contados: number;
            lineas?: components["schemas"]["RevisionConteoLineaResource"][];
            resumen?: components["schemas"]["ResumenConteoResource"];
        };
        /** RolResource */
        RolResource: {
            id: number;
            nombre: string;
            descripcion: string | null;
            es_sistema: boolean;
            usuarios_count?: number;
            permisos?: number[];
        };
        /** SerieInicioResource */
        SerieInicioResource: {
            /** @enum {string} */
            periodo: "7d" | "30d" | "12m";
            /** @enum {string} */
            agrupacion: "dia" | "mes";
            desde: string;
            hasta: string;
            puntos: {
                fecha: string;
                vendido: string;
                ventas_netas_comerciales: string;
            }[];
        };
        /** SesionResource */
        SesionResource: {
            usuario: components["schemas"]["UsuarioResource"];
            sucursal: {
                id: number;
                nombre: string;
            } | null;
            terminal: {
                id: number;
                nombre: string;
                sucursal_id: number;
            } | null;
            plan: {
                codigo: string;
                nombre: string;
                features: string[];
            } | null;
            limites: {
                terminales: {
                    maximo: number;
                    uso: number;
                };
                sucursales: {
                    maximo: number;
                    uso: number;
                };
            } | null;
            permisos: string[];
            modulos_activos: string[];
            regional: {
                locale: string;
                moneda: string;
                zona_horaria: string;
            };
            paleta: components["schemas"]["Paleta"];
            tpv: {
                /** @enum {string} */
                perfil_operativo: "retail" | "tecnico" | "rapida" | "medida" | "general";
                /** @enum {string} */
                vista_catalogo: "cuadricula" | "lista" | "express";
                /** @enum {string} */
                densidad: "comoda" | "compacta";
                mostrar_imagenes: boolean;
                mostrar_sku: boolean;
                mostrar_existencias: boolean;
                modo_tactil: boolean;
                ancho_carrito: number;
                minutos_bloqueo: number | null;
                /** @enum {string} */
                formato_impresion: "58mm" | "80mm" | "carta";
                impresion_automatica: boolean;
                mostrar_confirmacion: boolean;
                sonidos_activos: boolean;
                metodo_pago_predeterminado_id: number | null;
                atributos_visibles: number[];
                herramientas: ("consulta_precio" | "descuentos" | "devoluciones" | "historial" | "caja" | "bloqueo")[];
            } | null;
            licencia: {
                /** @enum {string} */
                estado: "sin_licencia" | "activa" | "prueba" | "vencida" | "revocada";
                /** @enum {string} */
                modo_operativo: "operativa" | "solo_lectura";
                /** @enum {string|null} */
                motivo: "revocada" | "instancia_distinta" | "token_invalido" | "gracia_agotada" | "prueba_vencida" | "reloj_atrasado" | null;
                gracia_hasta: string | null;
                soporte_hasta: string | null;
                prueba_hasta: string | null;
            } | null;
            perfil_giro: {
                clave: string;
                nombre: string;
            } | null;
            minutos_inactividad: number;
        };
        /** SubirImportacionCatalogoRequest */
        SubirImportacionCatalogoRequest: {
            /**
             * Format: binary
             * @description Maximum file size: 10240 kilobytes.
             */
            archivo: string;
            /** @enum {string} */
            modo?: "crear" | "actualizar";
        };
        /** Sucursal */
        Sucursal: {
            id: number;
            tenant_id: number;
            nombre: string;
            direccion: string | null;
            telefono: string | null;
            activo: boolean;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        /** SucursalResource */
        SucursalResource: {
            id: number;
            nombre: string;
            direccion: string | null;
            telefono: string | null;
            activo: boolean;
        };
        /** SucursalTraspasoResource */
        SucursalTraspasoResource: {
            id: number;
            nombre: string;
        };
        /** SupervisorDisponibleResource */
        SupervisorDisponibleResource: {
            id: number;
            nombre: string;
        };
        /** SuspenderVentaRequest */
        SuspenderVentaRequest: {
            cliente_id?: string | null;
            lista_precio_id?: number | null;
            etiqueta?: string | null;
            items: {
                variante_id: number;
                presentacion_id?: number | null;
                cantidad: number;
            }[];
        };
        /** TerminalResource */
        TerminalResource: {
            id: number;
            sucursal_id: number;
            nombre: string;
            activo: boolean;
        };
        /** TransformacionResource */
        TransformacionResource: {
            /** @description DAT-08: el identificador público es el ulid. */
            id: string;
            variante_origen_id: number;
            variante_destino_id: number;
            cantidad_origen: string;
            cantidad_destino: string;
            notas: string | null;
            /** Format: date-time */
            created_at: string;
        };
        /** TraspasoLineaResource */
        TraspasoLineaResource: {
            id: string;
            variante_id: number;
            /** @description C4: lo que identifica la línea en pantalla y en la remisión. */
            producto_nombre: string;
            variante_nombre: string | null;
            codigo_barras: string | null;
            cantidad_enviada: string;
            cantidad_recibida: string | null;
            cantidad_faltante: string | null;
            costo_unitario: string;
            valor_faltante: string | null;
            lotes?: components["schemas"]["LoteEnviadoResource"][];
        };
        /** TraspasoResource */
        TraspasoResource: {
            id: string;
            folio: string;
            /** @enum {string} */
            estado: "en_transito" | "recibido" | "cancelado";
            sucursal_origen_id: number;
            sucursal_destino_id: number;
            enviado_en: string | null;
            recibido_en: string | null;
            cancelado_en: string | null;
            /** @description C4: los nombres que pintan las pantallas y la remisión, sin otra consulta. */
            sucursal_origen_nombre: string;
            sucursal_destino_nombre: string;
            enviado_por_nombre: string | null;
            recibido_por_nombre: string | null;
            cancelado_por_nombre: string | null;
            valor_faltante?: string | null;
            lineas?: components["schemas"]["TraspasoLineaResource"][];
        };
        /** UnidadMedidaResource */
        UnidadMedidaResource: {
            id: number;
            nombre: string;
            abreviatura: string;
            /** @enum {string} */
            tipo: "entero" | "fraccionario";
            activo: boolean;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        /** UsuarioAdminResource */
        UsuarioAdminResource: {
            id: number;
            nombre: string;
            apellido: string | null;
            alias: string | null;
            correo: string;
            telefono: string | null;
            activo: boolean;
            /** Format: date-time */
            ultimo_login: string | null;
            dos_factor_confirmado: boolean;
            sucursal?: {
                id: number;
                nombre: string;
            } | null;
            roles?: {
                id: number;
                nombre: string;
            }[];
        };
        /** UsuarioResource */
        UsuarioResource: {
            id: number;
            nombre: string;
            apellido: string | null;
            correo: string;
            tenant_id: number | null;
            sucursal_id: number | null;
            es_superadmin: boolean;
            roles: string[];
            requiere_dos_factor: boolean;
            dos_factor_confirmado: boolean;
        };
        /** ValidarCuponRequest */
        ValidarCuponRequest: {
            codigo: string;
            total: number;
        };
        /** VentaLineaResource */
        VentaLineaResource: {
            id: string;
            variante_id: number;
            variante: {
                id: number;
                nombre: string | null;
                producto_nombre: string;
            } | null;
            cantidad: string;
            precio_unitario: string;
            descuento_aplicado: string;
            subtotal: string;
            importe_efectivo: string;
            /** @description DAT-03: la foto de la línea, nunca el catálogo actual. */
            lista_precio_nombre: string | null;
            regla_nombre: string | null;
            tasa_impuesto: string;
            exento: boolean;
            impuesto: string;
            unidad_medida_id: number;
            presentacion_id?: number | null;
            presentacion_nombre?: string;
            factor?: string;
        };
        /** VentaResource */
        VentaResource: {
            lista_precio_id: number | null;
            /** @description DAT-08: el identificador público es el ulid; el id interno no sale de la API. */
            id: string;
            folio: string | null;
            /** Format: date-time */
            fecha: string;
            cliente?: {
                id: string;
                nombre: string;
            } | null;
            total: string;
            monto_credito: string;
            descuento_cupon: string;
            descuento_manual: string;
            abono_previo: string;
            /** @enum {string} */
            estado: "completada" | "anulada";
            motivo_anulacion: string | null;
            /** Format: date-time */
            fecha_anulacion: string | null;
            es_venta_sombra: boolean;
            metodos_pago?: {
                metodo_pago_id: number;
                nombre: string;
                monto: string;
                efectivo_recibido: string | null;
                cambio: string | null;
            }[];
            detalles?: components["schemas"]["VentaLineaResource"][];
        };
        /** VentaSuspendidaLineaResource */
        VentaSuspendidaLineaResource: {
            variante_id: number;
            presentacion_id: number | null;
            cantidad: string;
            etiqueta: string;
        };
        /** VentaSuspendidaResource */
        VentaSuspendidaResource: {
            id: string;
            terminal_id: number;
            cliente_id: string | null;
            cliente_nombre: string | null;
            lista_precio_id: number | null;
            etiqueta: unknown;
            creada_en: string;
            items: components["schemas"]["VentaSuspendidaLineaResource"][];
        };
        /**
         * VistaCatalogoTpv
         * @enum {string}
         */
        VistaCatalogoTpv: "cuadricula" | "lista" | "express";
    };
    responses: {
        /** @description Unauthenticated */
        AuthenticationException: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    /** @description Error overview. */
                    message: string;
                };
            };
        };
        /** @description Validation error */
        ValidationException: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    /** @description Errors overview. */
                    message: string;
                    /** @description A detailed description of each field that failed validation. */
                    errors: {
                        [key: string]: string[];
                    };
                };
            };
        };
        /** @description Not found */
        ModelNotFoundException: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    /** @description Error overview. */
                    message: string;
                };
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type AbonoCuentaResource = components['schemas']['AbonoCuentaResource'];
export type AbonoPagarResource = components['schemas']['AbonoPagarResource'];
export type AbrirCajaRequest = components['schemas']['AbrirCajaRequest'];
export type AccionSupervisor = components['schemas']['AccionSupervisor'];
export type ActivarLicenciaRequest = components['schemas']['ActivarLicenciaRequest'];
export type ActualizarConfiguracionRequest = components['schemas']['ActualizarConfiguracionRequest'];
export type ActualizarConfiguracionSeguridadRequest = components['schemas']['ActualizarConfiguracionSeguridadRequest'];
export type ActualizarCotizacionRequest = components['schemas']['ActualizarCotizacionRequest'];
export type AjustarPuntosRequest = components['schemas']['AjustarPuntosRequest'];
export type AltaRapidaProductoRequest = components['schemas']['AltaRapidaProductoRequest'];
export type AnularGastoRequest = components['schemas']['AnularGastoRequest'];
export type AnularMovimientoEfectivoRequest = components['schemas']['AnularMovimientoEfectivoRequest'];
export type AnularVentaRequest = components['schemas']['AnularVentaRequest'];
export type ApartadoResource = components['schemas']['ApartadoResource'];
export type AplicarPerfilGiroRequest = components['schemas']['AplicarPerfilGiroRequest'];
export type AppModulesCuentasCobrarHttpRequestsRegistrarAbonoRequest = components['schemas']['App.Modules.CuentasCobrar.Http.Requests.RegistrarAbonoRequest'];
export type AsignarListaPrecioClienteRequest = components['schemas']['AsignarListaPrecioClienteRequest'];
export type AsignarRepartidorRequest = components['schemas']['AsignarRepartidorRequest'];
export type AtributoResource = components['schemas']['AtributoResource'];
export type AuditoriaResource = components['schemas']['AuditoriaResource'];
export type AutorizacionSupervisorResource = components['schemas']['AutorizacionSupervisorResource'];
export type AutorizarSupervisorRequest = components['schemas']['AutorizarSupervisorRequest'];
export type CajaCierreMetodoResource = components['schemas']['CajaCierreMetodoResource'];
export type CajaRemotaResource = components['schemas']['CajaRemotaResource'];
export type CajaSaldoResource = components['schemas']['CajaSaldoResource'];
export type CajaSesionResource = components['schemas']['CajaSesionResource'];
export type CambiarEstadoOrdenRequest = components['schemas']['CambiarEstadoOrdenRequest'];
export type CambiarEstadoPedidoRequest = components['schemas']['CambiarEstadoPedidoRequest'];
export type CambiarEstadoSucursalRequest = components['schemas']['CambiarEstadoSucursalRequest'];
export type CambiarPasswordRequest = components['schemas']['CambiarPasswordRequest'];
export type CancelarApartadoRequest = components['schemas']['CancelarApartadoRequest'];
export type CapturarConteoRequest = components['schemas']['CapturarConteoRequest'];
export type Categoria = components['schemas']['Categoria'];
export type CategoriaResource = components['schemas']['CategoriaResource'];
export type CerrarCajaRequest = components['schemas']['CerrarCajaRequest'];
export type ClienteResource = components['schemas']['ClienteResource'];
export type CodigoVentaResource = components['schemas']['CodigoVentaResource'];
export type ConciliarCorteRequest = components['schemas']['ConciliarCorteRequest'];
export type ConfiguracionSeguridadResource = components['schemas']['ConfiguracionSeguridadResource'];
export type ConfiguracionTenantResource = components['schemas']['ConfiguracionTenantResource'];
export type ConfiguracionTpvResource = components['schemas']['ConfiguracionTpvResource'];
export type ConfirmTwoFactorRequest = components['schemas']['ConfirmTwoFactorRequest'];
export type ConsolidadoCajaResource = components['schemas']['ConsolidadoCajaResource'];
export type ConteoInventarioLineaResource = components['schemas']['ConteoInventarioLineaResource'];
export type ConteoInventarioResource = components['schemas']['ConteoInventarioResource'];
export type ConvertirCotizacionRequest = components['schemas']['ConvertirCotizacionRequest'];
export type CopiarConfiguracionTpvRequest = components['schemas']['CopiarConfiguracionTpvRequest'];
export type CorteCajaResource = components['schemas']['CorteCajaResource'];
export type CorteConsolidadoCajaResource = components['schemas']['CorteConsolidadoCajaResource'];
export type CorteMetodoResource = components['schemas']['CorteMetodoResource'];
export type CotizacionDetalleResource = components['schemas']['CotizacionDetalleResource'];
export type CotizacionResource = components['schemas']['CotizacionResource'];
export type CotizacionVentaLineaResource = components['schemas']['CotizacionVentaLineaResource'];
export type CotizarVentaRequest = components['schemas']['CotizarVentaRequest'];
export type CrearApartadoRequest = components['schemas']['CrearApartadoRequest'];
export type CrearConteoRequest = components['schemas']['CrearConteoRequest'];
export type CrearCotizacionRequest = components['schemas']['CrearCotizacionRequest'];
export type CrearDevolucionRequest = components['schemas']['CrearDevolucionRequest'];
export type CrearEmpleadoRequest = components['schemas']['CrearEmpleadoRequest'];
export type CrearGastoRequest = components['schemas']['CrearGastoRequest'];
export type CrearInsumoRequest = components['schemas']['CrearInsumoRequest'];
export type CrearInteraccionRequest = components['schemas']['CrearInteraccionRequest'];
export type CrearOrdenProduccionRequest = components['schemas']['CrearOrdenProduccionRequest'];
export type CrearPedidoRequest = components['schemas']['CrearPedidoRequest'];
export type CrearPlanPagoRequest = components['schemas']['CrearPlanPagoRequest'];
export type CrearPrestamoRequest = components['schemas']['CrearPrestamoRequest'];
export type CrearProveedorRequest = components['schemas']['CrearProveedorRequest'];
export type CrearRecetaRequest = components['schemas']['CrearRecetaRequest'];
export type CrearTransformacionRequest = components['schemas']['CrearTransformacionRequest'];
export type CrearVentaRequest = components['schemas']['CrearVentaRequest'];
export type CreditoClienteResource = components['schemas']['CreditoClienteResource'];
export type CrmCampana = components['schemas']['CrmCampana'];
export type CrmCampanaResource = components['schemas']['CrmCampanaResource'];
export type CrmInteraccionResource = components['schemas']['CrmInteraccionResource'];
export type CuentaCobrarResource = components['schemas']['CuentaCobrarResource'];
export type CuentaPagarResource = components['schemas']['CuentaPagarResource'];
export type CuponResource = components['schemas']['CuponResource'];
export type DensidadTpv = components['schemas']['DensidadTpv'];
export type Departamento = components['schemas']['Departamento'];
export type DepartamentoResource = components['schemas']['DepartamentoResource'];
export type DesbloquearSesionRequest = components['schemas']['DesbloquearSesionRequest'];
export type DevolucionResource = components['schemas']['DevolucionResource'];
export type DocumentoConsolidadoCajaResource = components['schemas']['DocumentoConsolidadoCajaResource'];
export type ElegirTerminalRequest = components['schemas']['ElegirTerminalRequest'];
export type EmitirGiftCardRequest = components['schemas']['EmitirGiftCardRequest'];
export type EmpleadoResource = components['schemas']['EmpleadoResource'];
export type EnviarCampanaRequest = components['schemas']['EnviarCampanaRequest'];
export type EnviarTraspasoRequest = components['schemas']['EnviarTraspasoRequest'];
export type FechaConsolidadoCajaRequest = components['schemas']['FechaConsolidadoCajaRequest'];
export type FormatoImpresionTpv = components['schemas']['FormatoImpresionTpv'];
export type GastoCategoriaResource = components['schemas']['GastoCategoriaResource'];
export type GastoDelCorteResource = components['schemas']['GastoDelCorteResource'];
export type GastoResource = components['schemas']['GastoResource'];
export type GenerarNominaRequest = components['schemas']['GenerarNominaRequest'];
export type GiftCardResource = components['schemas']['GiftCardResource'];
export type GiftCardSaldoResource = components['schemas']['GiftCardSaldoResource'];
export type GuardarAtributoRequest = components['schemas']['GuardarAtributoRequest'];
export type GuardarAtributoValorRequest = components['schemas']['GuardarAtributoValorRequest'];
export type GuardarCategoriaRequest = components['schemas']['GuardarCategoriaRequest'];
export type GuardarClienteRequest = components['schemas']['GuardarClienteRequest'];
export type GuardarConfiguracionTpvRequest = components['schemas']['GuardarConfiguracionTpvRequest'];
export type GuardarConfiguracionTpvTerminalRequest = components['schemas']['GuardarConfiguracionTpvTerminalRequest'];
export type GuardarCuponRequest = components['schemas']['GuardarCuponRequest'];
export type GuardarDepartamentoRequest = components['schemas']['GuardarDepartamentoRequest'];
export type GuardarEscalonesRequest = components['schemas']['GuardarEscalonesRequest'];
export type GuardarGastoCategoriaRequest = components['schemas']['GuardarGastoCategoriaRequest'];
export type GuardarImagenProductoRequest = components['schemas']['GuardarImagenProductoRequest'];
export type GuardarInsumoStockRequest = components['schemas']['GuardarInsumoStockRequest'];
export type GuardarListaPrecioItemRequest = components['schemas']['GuardarListaPrecioItemRequest'];
export type GuardarListaPrecioRequest = components['schemas']['GuardarListaPrecioRequest'];
export type GuardarMetodoPagoRequest = components['schemas']['GuardarMetodoPagoRequest'];
export type GuardarMotivoAjusteRequest = components['schemas']['GuardarMotivoAjusteRequest'];
export type GuardarPinSesionRequest = components['schemas']['GuardarPinSesionRequest'];
export type GuardarPresentacionRequest = components['schemas']['GuardarPresentacionRequest'];
export type GuardarProductoVarianteRequest = components['schemas']['GuardarProductoVarianteRequest'];
export type GuardarReglaPrecioRequest = components['schemas']['GuardarReglaPrecioRequest'];
export type GuardarRolRequest = components['schemas']['GuardarRolRequest'];
export type GuardarSucursalRequest = components['schemas']['GuardarSucursalRequest'];
export type GuardarTerminalRequest = components['schemas']['GuardarTerminalRequest'];
export type GuardarUnidadMedidaRequest = components['schemas']['GuardarUnidadMedidaRequest'];
export type HerramientaTpv = components['schemas']['HerramientaTpv'];
export type ImportacionCatalogoResource = components['schemas']['ImportacionCatalogoResource'];
export type ImpresoAbonoResource = components['schemas']['ImpresoAbonoResource'];
export type ImpresoCorteResource = components['schemas']['ImpresoCorteResource'];
export type ImpresoMovimientoEfectivoResource = components['schemas']['ImpresoMovimientoEfectivoResource'];
export type ImpresoTraspasoResource = components['schemas']['ImpresoTraspasoResource'];
export type ImpresoVentaLineaResource = components['schemas']['ImpresoVentaLineaResource'];
export type ImpresoVentaResource = components['schemas']['ImpresoVentaResource'];
export type InsumoResource = components['schemas']['InsumoResource'];
export type InsumoStock = components['schemas']['InsumoStock'];
export type InventarioLoteResource = components['schemas']['InventarioLoteResource'];
export type LicenciaLocalResource = components['schemas']['LicenciaLocalResource'];
export type ListaPrecioClienteResource = components['schemas']['ListaPrecioClienteResource'];
export type ListaPrecioItemResource = components['schemas']['ListaPrecioItemResource'];
export type ListaPrecioResource = components['schemas']['ListaPrecioResource'];
export type LoteEnviadoResource = components['schemas']['LoteEnviadoResource'];
export type LoyaltyTransaccion = components['schemas']['LoyaltyTransaccion'];
export type MetodoCajaRemotaResource = components['schemas']['MetodoCajaRemotaResource'];
export type MetodoPagoResource = components['schemas']['MetodoPagoResource'];
export type MotivoAjusteResource = components['schemas']['MotivoAjusteResource'];
export type MovimientoEfectivoResource = components['schemas']['MovimientoEfectivoResource'];
export type MovimientoInventarioResource = components['schemas']['MovimientoInventarioResource'];
export type MovimientoLibroCorteResource = components['schemas']['MovimientoLibroCorteResource'];
export type NominaDetalleResource = components['schemas']['NominaDetalleResource'];
export type NominaResource = components['schemas']['NominaResource'];
export type NotaCreditoResource = components['schemas']['NotaCreditoResource'];
export type OrdenProduccionResource = components['schemas']['OrdenProduccionResource'];
export type OrdenarMetodosPagoRequest = components['schemas']['OrdenarMetodosPagoRequest'];
export type PagarCuotaRequest = components['schemas']['PagarCuotaRequest'];
export type PagoImpresoResource = components['schemas']['PagoImpresoResource'];
export type Paleta = components['schemas']['Paleta'];
export type PedidoItemResource = components['schemas']['PedidoItemResource'];
export type PedidoResource = components['schemas']['PedidoResource'];
export type PerfilGiroResource = components['schemas']['PerfilGiroResource'];
export type PerfilOperativoTpv = components['schemas']['PerfilOperativoTpv'];
export type Permiso = components['schemas']['Permiso'];
export type PlanPagoResource = components['schemas']['PlanPagoResource'];
export type PrecioEscalonResource = components['schemas']['PrecioEscalonResource'];
export type PresentacionResource = components['schemas']['PresentacionResource'];
export type PrestamoPago = components['schemas']['PrestamoPago'];
export type PrestamoResource = components['schemas']['PrestamoResource'];
export type ProductoRapidoResource = components['schemas']['ProductoRapidoResource'];
export type ProductoResource = components['schemas']['ProductoResource'];
export type ProductoVarianteResource = components['schemas']['ProductoVarianteResource'];
export type ProveedorResource = components['schemas']['ProveedorResource'];
export type RecargarGiftCardRequest = components['schemas']['RecargarGiftCardRequest'];
export type RecetaIngrediente = components['schemas']['RecetaIngrediente'];
export type RecetaResource = components['schemas']['RecetaResource'];
export type RecibirTraspasoRequest = components['schemas']['RecibirTraspasoRequest'];
export type RegistrarAbonoRequest = components['schemas']['RegistrarAbonoRequest'];
export type RegistrarCompraRequest = components['schemas']['RegistrarCompraRequest'];
export type RegistrarMovimientoEfectivoRequest = components['schemas']['RegistrarMovimientoEfectivoRequest'];
export type RegistrarMovimientoRequest = components['schemas']['RegistrarMovimientoRequest'];
export type RegistrarPagoPrestamoRequest = components['schemas']['RegistrarPagoPrestamoRequest'];
export type RegistrarPagoRequest = components['schemas']['RegistrarPagoRequest'];
export type ReglaPrecioResource = components['schemas']['ReglaPrecioResource'];
export type ResumenConteoResource = components['schemas']['ResumenConteoResource'];
export type RevisarCorteRequest = components['schemas']['RevisarCorteRequest'];
export type RevisionConteoLineaResource = components['schemas']['RevisionConteoLineaResource'];
export type RevisionConteoResource = components['schemas']['RevisionConteoResource'];
export type RolResource = components['schemas']['RolResource'];
export type SerieInicioResource = components['schemas']['SerieInicioResource'];
export type SesionResource = components['schemas']['SesionResource'];
export type SubirImportacionCatalogoRequest = components['schemas']['SubirImportacionCatalogoRequest'];
export type Sucursal = components['schemas']['Sucursal'];
export type SucursalResource = components['schemas']['SucursalResource'];
export type SucursalTraspasoResource = components['schemas']['SucursalTraspasoResource'];
export type SupervisorDisponibleResource = components['schemas']['SupervisorDisponibleResource'];
export type SuspenderVentaRequest = components['schemas']['SuspenderVentaRequest'];
export type TerminalResource = components['schemas']['TerminalResource'];
export type TransformacionResource = components['schemas']['TransformacionResource'];
export type TraspasoLineaResource = components['schemas']['TraspasoLineaResource'];
export type TraspasoResource = components['schemas']['TraspasoResource'];
export type UnidadMedidaResource = components['schemas']['UnidadMedidaResource'];
export type UsuarioAdminResource = components['schemas']['UsuarioAdminResource'];
export type UsuarioResource = components['schemas']['UsuarioResource'];
export type ValidarCuponRequest = components['schemas']['ValidarCuponRequest'];
export type VentaLineaResource = components['schemas']['VentaLineaResource'];
export type VentaResource = components['schemas']['VentaResource'];
export type VentaSuspendidaLineaResource = components['schemas']['VentaSuspendidaLineaResource'];
export type VentaSuspendidaResource = components['schemas']['VentaSuspendidaResource'];
export type VistaCatalogoTpv = components['schemas']['VistaCatalogoTpv'];
export type ResponseAuthenticationException = components['responses']['AuthenticationException'];
export type ResponseValidationException = components['responses']['ValidationException'];
export type ResponseModelNotFoundException = components['responses']['ModelNotFoundException'];
export type $defs = Record<string, never>;
export interface operations {
    "auditoria.global": {
        parameters: {
            query?: {
                tabla?: string | null;
                usuario_id?: number | null;
                fecha_desde?: string | null;
                fecha_hasta?: string | null;
                accion?: "create" | "update" | "delete" | null;
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Campo de orden: created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AuditoriaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: number;
                            filtros_aplicados: {
                                [key: string]: unknown;
                            };
                            permisos: {
                                [key: string]: boolean;
                            };
                            tablas: string[];
                            acciones: string[];
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "apartado.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por folio o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: fecha_creacion, fecha_vencimiento o total. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Nombre del cliente. */
                filtro_cliente?: string;
                /** @description Estado del apartado: activo, completado o cancelado. */
                filtro_estado?: string;
                /** @description Solo apartados activos vencidos. */
                filtro_vencidos?: boolean;
                /** @description Solo apartados activos que vencen en los proximos 7 dias. */
                filtro_por_vencer?: boolean;
                /** @description Solo apartados con total mayor que lo abonado. */
                filtro_con_saldo?: boolean;
                /** @description Fecha de creacion desde. */
                filtro_fecha_creacion_desde?: string;
                /** @description Fecha de creacion hasta. */
                filtro_fecha_creacion_hasta?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ApartadoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "apartado.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearApartadoRequest"];
            };
        };
        responses: {
            /** @description `ApartadoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "apartado.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The apartado ulid */
                apartado: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                abonar: boolean;
                                cancelar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "apartado.registrarAbono": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The apartado ulid */
                apartado: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarAbonoRequest"];
            };
        };
        responses: {
            /** @description `ApartadoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "apartado.liquidar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The apartado ulid */
                apartado: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ApartadoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "apartado.cancelar": {
        parameters: {
            query?: never;
            header: {
                /** @description Token opaco de supervisor para la operación autorizada. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The apartado ulid */
                apartado: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CancelarApartadoRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApartadoResource"] & Record<string, never>;
                        meta: {
                            tiene_abonos_pendientes: boolean;
                            monto_abonado_pendiente: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "atributo.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * @description Array of `AtributoResource`
             *
             *     Array of `AtributoResource`
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    } | {
                        data: (components["schemas"]["AtributoResource"] & Record<string, never>)[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "atributo.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarAtributoRequest"];
            };
        };
        responses: {
            /** @description `AtributoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "atributo.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The atributo ID */
                atributo: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `AtributoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "atributo.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The atributo ID */
                atributo: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarAtributoRequest"];
            };
        };
        responses: {
            /** @description `AtributoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "atributo.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The atributo ID */
                atributo: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "atributoValor.store": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The atributo ID */
                atributo: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarAtributoValorRequest"];
            };
        };
        responses: {
            /** @description `AtributoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "atributoValor.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The valor ID */
                valor: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarAtributoValorRequest"];
            };
        };
        responses: {
            /** @description `AtributoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AtributoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "atributoValor.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The valor ID */
                valor: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "auditoria.index": {
        parameters: {
            query: {
                tabla: string;
                /**
                 * @description DAT-08: los registros que la API publica por ulid (modelo con RutaPorUlid) se piden
                 *     por ese ulid; el resto, por su id. toDto() traduce el ulid al id interno.
                 */
                registro_id: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: number;
                            tabla_afectada: string;
                            registro_id: number;
                            /** @enum {string} */
                            accion: "create" | "update" | "delete";
                            usuario_id: number | null;
                            usuario_nombre: string | null;
                            cambios: {
                                [key: string]: {
                                    antes: unknown;
                                    despues: unknown;
                                };
                            } | null;
                            /** Format: date-time */
                            fecha: string;
                        }[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "autorizacionSupervisor.disponibles": {
        parameters: {
            query: {
                accion: components["schemas"]["AccionSupervisor"];
                recurso?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `SupervisorDisponibleResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SupervisorDisponibleResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "autorizacionSupervisor.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutorizarSupervisorRequest"];
            };
        };
        responses: {
            /** @description `AutorizacionSupervisorResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AutorizacionSupervisorResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "caja.actual": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CajaSesionResource"] | null;
                        meta: {
                            resumen: {
                                ventas_count: number;
                                /**
                                 * @description D25: con el cierre ciego, sin caja.ver_esperado llega null (con el fondo dan el esperado).
                                 *     Es null y no se omite: meta es un arreglo literal y el contrato lo describe campo por campo.
                                 */
                                total_ventas: string | null;
                                total_retiros: string | null;
                                total_depositos: string | null;
                                total_gastos: string;
                                metodos: components["schemas"]["CajaSaldoResource"][];
                            } | null;
                            permisos: {
                                abrir: boolean;
                                cerrar: boolean;
                                gastos_ver: boolean;
                                gastos_crear: boolean;
                            };
                            /** @description D25: false solo con el cierre ciego encendido y sin caja.ver_esperado. */
                            ver_esperado: boolean;
                            suspendidas_terminal: number;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "caja.abrir": {
        parameters: {
            query?: never;
            header: {
                /** @description Autorización para abrir después de consolidar la fecha operativa. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AbrirCajaRequest"];
            };
        };
        responses: {
            /** @description `CajaSesionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CajaSesionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "caja.cerrar": {
        parameters: {
            query?: never;
            header: {
                /** @description Token opaco de supervisor para la operación autorizada. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The caja sesion ulid */
                cajaSesion: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CerrarCajaRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CajaSesionResource"] & Record<string, never>;
                        desglose: {
                            total_retiros: string | null;
                            total_depositos: string | null;
                            total_gastos: string;
                            total_abonos_cxc: string;
                            total_recargas_gc: string;
                            total_pagos_cxp: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "tpv.cajasRemotas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CajaRemotaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CajaRemotaResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "categoria.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre. */
                q?: string;
                /** @description Nombre. */
                filtro_nombre?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Campo de orden: nombre o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CategoriaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    } | {
                        data: components["schemas"]["Categoria"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "categoria.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarCategoriaRequest"];
            };
        };
        responses: {
            /** @description `CategoriaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "categoria.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CategoriaResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "categoria.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarCategoriaRequest"];
            };
        };
        responses: {
            /** @description `CategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "categoria.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cliente.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre, RFC, documento fiscal o telefono. */
                q?: string;
                /** @description Campo de orden: nombre, documento_fiscal o fecha_registro. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Nombre del cliente. */
                filtro_nombre?: string;
                /** @description Documento fiscal del cliente. */
                filtro_documento_fiscal?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Fecha de registro desde. */
                filtro_fecha_registro_desde?: string;
                /** @description Fecha de registro hasta. */
                filtro_fecha_registro_hasta?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ClienteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ClienteResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "cliente.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarClienteRequest"];
            };
        };
        responses: {
            /** @description `ClienteResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ClienteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cliente.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ClienteResource"];
                        meta: {
                            permisos: {
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cliente.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarClienteRequest"];
            };
        };
        responses: {
            /** @description `ClienteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ClienteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cliente.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ClienteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ClienteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "tpv.codigoVenta": {
        parameters: {
            query: {
                codigo: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CodigoVentaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CodigoVentaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "compra.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarCompraRequest"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: string;
                            folio: string;
                            total: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "configuracion.show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConfiguracionTenantResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTenantResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "configuracion.update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActualizarConfiguracionRequest"];
            };
        };
        responses: {
            /** @description `ConfiguracionTenantResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTenantResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "configuracion.publica": {
        parameters: {
            query?: {
                /** @description También publica los días de aviso de caducidad, el margen objetivo y la tasa de IVA del negocio. */
                inventario?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        codigo_barras_automatico: boolean;
                        dias_aviso_caducidad?: number;
                        margen_objetivo: string | null;
                        tasa_iva_default: string;
                        unidad_por_defecto: string;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "configuracionSeguridad.show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConfiguracionSeguridadResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfiguracionSeguridadResource"];
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "configuracionSeguridad.update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActualizarConfiguracionSeguridadRequest"];
            };
        };
        responses: {
            /** @description `ConfiguracionSeguridadResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfiguracionSeguridadResource"];
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "configuracionTpv.showTerminal": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConfiguracionTpvResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTpvResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "configuracionTpv.updateTerminal": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["GuardarConfiguracionTpvTerminalRequest"];
            };
        };
        responses: {
            /** @description `ConfiguracionTpvResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTpvResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "configuracionTpv.destroyTerminal": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "configuracionTpv.copiarTerminal": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CopiarConfiguracionTpvRequest"];
            };
        };
        responses: {
            /** @description `ConfiguracionTpvResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTpvResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "configuracionTpv.show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConfiguracionTpvResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTpvResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "configuracionTpv.update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["GuardarConfiguracionTpvRequest"];
            };
        };
        responses: {
            /** @description `ConfiguracionTpvResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConfiguracionTpvResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "consolidadoCaja.show": {
        parameters: {
            query: {
                fecha_operativa: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConsolidadoCajaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConsolidadoCajaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "consolidadoCaja.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["FechaConsolidadoCajaRequest"];
            };
        };
        responses: {
            /** @description `ConsolidadoCajaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConsolidadoCajaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "conteoInventario.index": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                q?: string;
                sort_field?: string;
                sort_order?: string;
                filtro_sucursal_id?: number;
                filtro_estado?: string;
                filtro_fecha_desde?: string;
                filtro_fecha_hasta?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                ver: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "conteoInventario.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearConteoRequest"];
            };
        };
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "conteoInventario.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "conteoInventario.revision": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `RevisionConteoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RevisionConteoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "conteoInventario.capturar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CapturarConteoRequest"];
            };
        };
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "conteoInventario.noContadosACero": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "conteoInventario.aplicar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "conteoInventario.cancelar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The conteo ulid */
                conteo: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ConteoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ConteoInventarioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "corteCaja.index": {
        parameters: {
            query?: {
                filtro_fecha_operativa_desde?: string;
                filtro_fecha_operativa_hasta?: string;
                filtro_sucursal_id?: number;
                filtro_terminal_id?: number;
                filtro_usuario_id?: number;
                filtro_estado?: string;
                filtro_con_diferencia?: boolean;
                filtro_por_conciliar?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CorteCajaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CorteCajaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                conciliar: boolean;
                                ver_esperado: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "corteCaja.csv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "corteCaja.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The corte ulid */
                corte: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CorteCajaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CorteCajaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "corteCaja.conciliar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The corte ulid */
                corte: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConciliarCorteRequest"];
            };
        };
        responses: {
            /** @description `CorteMetodoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CorteMetodoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "corteCaja.revisar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The corte ulid */
                corte: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RevisarCorteRequest"];
            };
        };
        responses: {
            /** @description `CorteCajaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CorteCajaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cotizacion.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por numero de cotizacion o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: id, total, created_at o fecha_vencimiento. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Estado: pendiente, convertida, vencida o anulada; vacio para todos. */
                filtro_estado?: string;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Numero de cotizacion. */
                filtro_numero_cotizacion?: string;
                /** @description Nombre del cliente. */
                filtro_cliente?: string;
                /** @description Solo cotizaciones vencidas por estado o fecha. */
                filtro_vencidas?: boolean;
                /** @description Fecha de creacion desde. */
                desde?: string;
                /** @description Fecha de creacion hasta. */
                hasta?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CotizacionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CotizacionResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "cotizacion.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearCotizacionRequest"];
            };
        };
        responses: {
            /** @description `CotizacionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CotizacionResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cotizacion.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cotizacion ulid */
                cotizacion: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CotizacionResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cotizacion.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cotizacion ulid */
                cotizacion: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActualizarCotizacionRequest"];
            };
        };
        responses: {
            /** @description `CotizacionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CotizacionResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cotizacion.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cotizacion ulid */
                cotizacion: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Cotización anulada correctamente.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cotizacion.convertir": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The cotizacion ulid */
                cotizacion: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConvertirCotizacionRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Cotización convertida a venta correctamente.";
                        /** @description DAT-08: la venta creada se publica por su ulid. */
                        venta_id: string;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "crmAvanzado.interacciones": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CrmInteraccionResource"][];
                        meta: {
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "crmAvanzado.crearInteraccion": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearInteraccionRequest"];
            };
        };
        responses: {
            /** @description `CrmInteraccionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CrmInteraccionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "crmAvanzado.loyalty": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            cliente: {
                                id: number;
                                nombre: string;
                            };
                            puntos_loyalty: number;
                            puntos_acumulados: number;
                            historial: {
                                id: number;
                                tenant_id: number;
                                cliente_id: number;
                                /** @enum {string} */
                                tipo: "ganados" | "canjeados" | "vencidos" | "ajuste";
                                puntos: number;
                                referencia_tabla: string | null;
                                referencia_id: number | null;
                                expira_en: string | null;
                                created_at: string;
                            }[];
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "crmAvanzado.ajustarPuntos": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AjustarPuntosRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Puntos ajustados correctamente.";
                        data: {
                            id: number;
                            tenant_id: number;
                            cliente_id: number;
                            /** @enum {string} */
                            tipo: "ganados" | "canjeados" | "vencidos" | "ajuste";
                            puntos: number;
                            referencia_tabla: string | null;
                            referencia_id: number | null;
                            expira_en: string | null;
                            created_at: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "crmAvanzado.enviarCampana": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EnviarCampanaRequest"];
            };
        };
        responses: {
            /** @description `CrmCampanaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CrmCampanaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "crmAvanzado.reporte": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            clientes_por_segmento: {
                                nuevo: number;
                                frecuente: number;
                                vip: number;
                                inactivo: number;
                            };
                            interacciones_por_tipo: {
                                [key: string]: number;
                            };
                            loyalty: {
                                puntos_ganados_total: number;
                                puntos_canjeados_total: number;
                                puntos_vencidos_total: number;
                                saldo_actual_total: number;
                            };
                            campanas_recientes: {
                                id: number;
                                asunto: string;
                                /** @enum {string|null} */
                                segmento: "todos" | "nuevo" | "frecuente" | "vip" | "inactivo" | null;
                                destinatarios: number;
                                enviado_en: string;
                            }[];
                            detalle: {
                                id: number;
                                asunto: string;
                                /** @enum {string|null} */
                                segmento: "todos" | "nuevo" | "frecuente" | "vip" | "inactivo" | null;
                                destinatarios: number;
                                enviado_en: string;
                            }[];
                        };
                        meta: {
                            page: number;
                            rows: number;
                            total: number;
                            filtros_aplicados: {
                                [key: string]: string;
                            };
                            permisos: {
                                exportar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "crmAvanzado.exportar": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Archivo CSV del reporte */
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description Falta el permiso de lectura o reportes.exportar */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        error_code: string;
                    };
                };
            };
            /** @description Filtros inválidos o más de 10 000 filas */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "reporte_exportacion_limite";
                        limite: number;
                    } | {
                        message: string;
                        errors: {
                            [key: string]: string[];
                        };
                    };
                };
            };
        };
    };
    "cuentaCobrar.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por folio de la venta o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: id, monto_total, saldo_pendiente, fecha_vencimiento o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Estado: pendiente, pagada o anulada; vacio para todos. */
                filtro_estado?: string;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Solo cuentas pendientes vencidas. */
                vencidas?: boolean;
                /** @description Vencimiento desde. */
                filtro_fecha_vencimiento_desde?: string;
                /** @description Vencimiento hasta. */
                filtro_fecha_vencimiento_hasta?: string;
                /** @description Saldo pendiente minimo. */
                filtro_saldo_pendiente_min?: number;
                /** @description Nombre del cliente. */
                filtro_cliente?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CuentaCobrarResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuentaCobrarResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "cuentaCobrar.reporte": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            fecha_corte: string;
                            total_pendiente: string;
                            total_vencido: string;
                            por_antiguedad: {
                                al_dia: string;
                                vencido_1_30: string;
                                vencido_31_60: string;
                                vencido_61_90: string;
                                vencido_90_mas: string;
                            };
                            por_cliente: {
                                /** @description DAT-08: el cliente se publica por su ulid. */
                                cliente_id: string | null;
                                cliente_nombre: string | null;
                                saldo_pendiente: string;
                                cuentas_pendientes: number;
                            }[];
                            detalle: {
                                id: string;
                                cliente_nombre: string | null;
                                fecha_vencimiento: string | null;
                                saldo_pendiente: string;
                            }[];
                        };
                        meta: {
                            page: number;
                            rows: number;
                            total: number;
                            filtros_aplicados: {
                                [key: string]: string;
                            };
                            permisos: {
                                exportar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cuentaCobrar.exportar": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Archivo CSV del reporte */
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description Falta el permiso de lectura o reportes.exportar */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        error_code: string;
                    };
                };
            };
            /** @description Filtros inválidos o más de 10 000 filas */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "reporte_exportacion_limite";
                        limite: number;
                    } | {
                        message: string;
                        errors: {
                            [key: string]: string[];
                        };
                    };
                };
            };
        };
    };
    "cuentaCobrar.creditoCliente": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CreditoClienteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CreditoClienteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cuentaCobrar.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cuenta cobrar ulid */
                cuentaCobrar: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CuentaCobrarResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuentaCobrarResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cuentaCobrar.registrarAbono": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The cuenta cobrar ulid */
                cuentaCobrar: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["App.Modules.CuentasCobrar.Http.Requests.RegistrarAbonoRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            /** @description DAT-08: el abono sale por su Resource (ulid), no como modelo crudo con ids internos. */
                            abono: components["schemas"]["AbonoCuentaResource"];
                            cuenta: {
                                id: string;
                                saldo_pendiente: string;
                                /** @enum {string} */
                                estado: "pendiente" | "pagada" | "anulada";
                            };
                        };
                        /** @constant */
                        message: "Abono registrado correctamente";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cuentaCobrar.anular": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The cuenta cobrar ulid */
                cuentaCobrar: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Cuenta por cobrar anulada correctamente.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cuentaPagar.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por folio de la compra o razon social del proveedor. */
                q?: string;
                /** @description Campo de orden: id, monto_total, saldo_pendiente, fecha_vencimiento o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Estado: pendiente, pagada o anulada; vacio para todos. */
                filtro_estado?: string;
                /** @description Id interno del proveedor del tenant. */
                filtro_proveedor_id?: number;
                /** @description Solo cuentas pendientes vencidas. */
                vencidas?: boolean;
                /** @description Vencimiento desde. */
                filtro_fecha_vencimiento_desde?: string;
                /** @description Vencimiento hasta. */
                filtro_fecha_vencimiento_hasta?: string;
                /** @description Saldo pendiente minimo. */
                filtro_saldo_pendiente_min?: number;
                /** @description Razon social del proveedor. */
                filtro_proveedor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CuentaPagarResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuentaPagarResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "cuentaPagar.reporte": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            fecha_corte: string;
                            total_pendiente: string;
                            total_vencido: string;
                            por_antiguedad: {
                                al_dia: string;
                                vencido_1_30: string;
                                vencido_31_60: string;
                                vencido_61_90: string;
                                vencido_90_mas: string;
                            };
                            por_proveedor: {
                                proveedor_id: number;
                                proveedor_nombre: string | null;
                                saldo_pendiente: string;
                                cuentas_pendientes: number;
                            }[];
                            detalle: {
                                id: string;
                                proveedor_nombre: string | null;
                                fecha_vencimiento: string | null;
                                saldo_pendiente: string;
                            }[];
                        };
                        meta: {
                            page: number;
                            rows: number;
                            total: number;
                            filtros_aplicados: {
                                [key: string]: string;
                            };
                            permisos: {
                                exportar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cuentaPagar.exportar": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                limite?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Archivo CSV del reporte */
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description Falta el permiso de lectura o reportes.exportar */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        error_code: string;
                    };
                };
            };
            /** @description Filtros inválidos o más de 10 000 filas */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "reporte_exportacion_limite";
                        limite: number;
                    } | {
                        message: string;
                        errors: {
                            [key: string]: string[];
                        };
                    };
                };
            };
        };
    };
    "cuentaPagar.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cuenta pagar ulid */
                cuentaPagar: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CuentaPagarResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuentaPagarResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cuentaPagar.registrarPago": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The cuenta pagar ulid */
                cuentaPagar: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarPagoRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            /** @description DAT-08: el pago sale por su Resource (ulid), no como modelo crudo con ids internos. */
                            abono: components["schemas"]["AbonoPagarResource"];
                            cuenta: {
                                id: string;
                                saldo_pendiente: string;
                                /** @enum {string} */
                                estado: "pendiente" | "pagada" | "anulada";
                            };
                        };
                        /** @constant */
                        message: "Pago registrado correctamente";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cuentaPagar.anular": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The cuenta pagar ulid */
                cuentaPagar: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Cuenta por pagar anulada correctamente.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cupon.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por codigo o nombre. */
                q?: string;
                /** @description Codigo o nombre. */
                filtro_nombre?: string;
                /** @description Tipo de cupon. */
                filtro_tipo?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description vigentes, vencidos o futuros. */
                filtro_vigencia?: string;
                /** @description Campo de orden. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `CuponResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuponResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "cupon.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarCuponRequest"];
            };
        };
        responses: {
            /** @description `CuponResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuponResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cupon.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cupon ID */
                cupon: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuponResource"];
                        meta: {
                            permisos: {
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cupon.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cupon ID */
                cupon: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarCuponRequest"];
            };
        };
        responses: {
            /** @description `CuponResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuponResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "cupon.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cupon ID */
                cupon: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `CuponResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["CuponResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "cupon.validar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ValidarCuponRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            cupon: {
                                id: string;
                                codigo: string;
                                nombre: string;
                                /** @enum {string} */
                                tipo: "porcentaje" | "monto_fijo";
                                porcentaje: string | null;
                                monto: string | null;
                            };
                            descuento: string;
                            total_con_descuento: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "departamento.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre. */
                q?: string;
                /** @description Nombre. */
                filtro_nombre?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Campo de orden: nombre o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `DepartamentoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DepartamentoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    } | {
                        data: components["schemas"]["Departamento"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "departamento.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarDepartamentoRequest"];
            };
        };
        responses: {
            /** @description `DepartamentoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DepartamentoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "departamento.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The departamento ID */
                departamento: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DepartamentoResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "departamento.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The departamento ID */
                departamento: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarDepartamentoRequest"];
            };
        };
        responses: {
            /** @description `DepartamentoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DepartamentoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "departamento.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The departamento ID */
                departamento: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `DepartamentoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DepartamentoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "devolucion.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por folio de devolucion o de la venta origen. */
                q?: string;
                /** @description Campo de orden: fecha o diferencia. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Ulid de la venta origen. */
                filtro_venta_id?: string;
                /** @description Tipo: devolucion o cambio. */
                filtro_tipo?: string;
                /** @description Fecha desde. */
                filtro_fecha_desde?: string;
                /** @description Fecha hasta. */
                filtro_fecha_hasta?: string;
                /** @description Sucursal visible para quien tiene sucursales.todas. */
                filtro_sucursal_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `DevolucionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DevolucionResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "devolucion.store": {
        parameters: {
            query?: never;
            header: {
                /** @description Token opaco de supervisor para la operación autorizada. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearDevolucionRequest"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DevolucionResource"] & Record<string, never>;
                        nota_credito: {
                            id: string;
                            folio: string;
                            monto_original: string;
                        } | null;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "devolucion.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The devolucion ulid */
                devolucion: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `DevolucionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DevolucionResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "dispositivosConfiables.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: number;
                            user_agent: string | null;
                            ip_registro: string | null;
                            /** Format: date-time */
                            fecha_creacion: string;
                            /** Format: date-time */
                            fecha_expiracion: string;
                            es_actual: boolean;
                        }[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "dispositivosConfiables.destroyTodos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "dispositivosConfiables.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                dispositivo: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "gasto.csv": {
        parameters: {
            query?: {
                /** @description DAT-08: la sesión de caja llega por su ulid publicado; toDto() la traduce al id. */
                filtro_estado?: "activo" | "anulado" | null;
                filtro_categoria_id?: number | null;
                filtro_usuario_id?: number | null;
                caja_sesion_id?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "gasto.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The gasto ulid */
                gasto: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `GastoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "gasto.anular": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The gasto ulid */
                gasto: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AnularGastoRequest"];
            };
        };
        responses: {
            /** @description `GastoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "gasto.index": {
        parameters: {
            query?: {
                /** @description DAT-08: la sesión de caja llega por su ulid publicado; toDto() la traduce al id. */
                filtro_estado?: "activo" | "anulado" | null;
                filtro_categoria_id?: number | null;
                filtro_usuario_id?: number | null;
                caja_sesion_id?: string | null;
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por descripcion. */
                q?: string;
                /** @description Fecha desde. */
                filtro_fecha_desde?: string;
                /** @description Fecha hasta. */
                filtro_fecha_hasta?: string;
                /** @description Monto minimo. */
                filtro_monto_min?: number;
                /** @description Monto maximo. */
                filtro_monto_max?: number;
                /** @description Sucursal visible para quien tiene sucursales.todas. */
                filtro_sucursal_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `GastoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "gasto.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearGastoRequest"];
            };
        };
        responses: {
            /** @description `GastoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "gastoCategoria.index": {
        parameters: {
            query?: {
                /** @description Filtra categorías activas. Vacío incluye todas. */
                filtro_activo?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `GastoCategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoCategoriaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "gastoCategoria.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarGastoCategoriaRequest"];
            };
        };
        responses: {
            /** @description `GastoCategoriaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoCategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
            /** @description An error */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example
                         */
                        message: string;
                    };
                };
            };
        };
    };
    "gastoCategoria.opciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `GastoCategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoCategoriaResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "gastoCategoria.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `GastoCategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoCategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "gastoCategoria.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarGastoCategoriaRequest"];
            };
        };
        responses: {
            /** @description `GastoCategoriaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GastoCategoriaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "gastoCategoria.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The categoria ID */
                categoria: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "giftCard.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por codigo o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: id, saldo_actual o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Estado de la gift card; vacio para todas. */
                filtro_estado?: string;
                /** @description Codigo de la gift card. */
                filtro_codigo?: string;
                /** @description Solo gift cards activas con saldo. */
                filtro_con_saldo?: boolean;
                /** @description Solo gift cards expiradas o activas con fecha vencida. */
                filtro_vencidas?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `GiftCardResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GiftCardResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "giftCard.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EmitirGiftCardRequest"];
            };
        };
        responses: {
            /** @description `GiftCardResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GiftCardResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "giftCard.saldo": {
        parameters: {
            query: {
                codigo: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `GiftCardSaldoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GiftCardSaldoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description Saldo no disponible para el código indicado. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "gift_card_saldo_no_disponible";
                    };
                };
            };
            422: components["responses"]["ValidationException"];
            /** @description Límite de 10 consultas de saldo por minuto y usuario. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "demasiadas_solicitudes";
                    };
                };
            };
        };
    };
    "giftCard.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The gift card ulid */
                giftCard: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `GiftCardResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GiftCardResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "giftCard.recargar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The gift card ulid */
                giftCard: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecargarGiftCardRequest"];
            };
        };
        responses: {
            /** @description `GiftCardResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["GiftCardResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "giftCard.cancelar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The gift card ulid */
                giftCard: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Gift Card cancelada correctamente.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "productos.imagen.ver": {
        parameters: {
            query?: {
                tenant?: number;
            };
            header?: never;
            path: {
                producto: number;
                version: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    "Transfer-Encoding": "chunked";
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
        };
    };
    "imagenProducto.store": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["GuardarImagenProductoRequest"];
            };
        };
        responses: {
            /** @description `ProductoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "imagenProducto.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ProductoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "importacionCatalogo.plantilla": {
        parameters: {
            query?: {
                formato?: "csv" | "xlsx";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Plantilla del catálogo */
            200: {
                headers: {
                    "Transfer-Encoding": "chunked";
                    [name: string]: unknown;
                };
                content: {
                    "text/html": string;
                    "text/csv": string;
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "importacionCatalogo.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["SubirImportacionCatalogoRequest"];
            };
        };
        responses: {
            /** @description `ImportacionCatalogoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImportacionCatalogoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "importacionCatalogo.aplicar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The importacion ulid */
                importacion: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ImportacionCatalogoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImportacionCatalogoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "importacionCatalogo.exportacion": {
        parameters: {
            query?: {
                formato?: "csv" | "xlsx";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Catálogo y existencias de la sucursal */
            200: {
                headers: {
                    "Transfer-Encoding": "chunked";
                    [name: string]: unknown;
                };
                content: {
                    "text/html": string;
                    "text/csv": string;
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "apartados.impresoAbono": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The apartado ulid */
                apartado: string;
                /** @description The abono ulid */
                abono: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ImpresoAbonoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImpresoAbonoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "impresosTpv.corte": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The caja sesion ulid */
                cajaSesion: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ImpresoCorteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImpresoCorteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "impresosTpv.venta": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The venta ulid */
                venta: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ImpresoVentaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImpresoVentaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "inicio.resumen": {
        parameters: {
            query?: {
                sucursal_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            fecha_corte: string;
                            zona_horaria: string;
                            sucursal_id: number | null;
                            ventas_hoy: {
                                cantidad: number;
                                total: string;
                            };
                            gastos_hoy: string;
                            ventas_netas_comerciales_mes: string;
                            productos_activos: number;
                            alertas_stock_bajo: number;
                            comparaciones: {
                                ventas_hoy: {
                                    anterior: string;
                                    variacion_porcentaje: string | null;
                                    desde: string;
                                    hasta: string;
                                };
                                tickets_hoy: {
                                    anterior: number;
                                    variacion_porcentaje: string | null;
                                    desde: string;
                                    hasta: string;
                                };
                                gastos_hoy: {
                                    anterior: string;
                                    variacion_porcentaje: string | null;
                                    desde: string;
                                    hasta: string;
                                };
                                ventas_netas_comerciales_mes: {
                                    anterior: string;
                                    variacion_porcentaje: string | null;
                                    desde: string;
                                    hasta: string;
                                };
                            };
                            ventas_ultimos_siete_dias: {
                                fecha: string;
                                vendido: string;
                                ventas_netas_comerciales: string;
                            }[];
                            ranking_variantes: {
                                unidad: {
                                    id: number;
                                    nombre: string | null;
                                };
                                variantes: string;
                            }[];
                            apartados_por_vencer: {
                                id: string;
                                folio: string | null;
                                cliente_nombre: string | null;
                                fecha_vencimiento: string;
                                dias_para_vencer: number;
                                total: string;
                                total_abonado: string;
                            }[];
                            lotes_por_caducar?: number;
                            traspasos_por_recibir?: number;
                            rentabilidad_mes?: {
                                ingreso_sin_iva: string;
                                costo_neto_ventas: string;
                                utilidad_bruta: string;
                                margen_porcentaje: string | null;
                                merma: string;
                                resultado_despues_merma: string;
                                lineas_sin_costo: number;
                            } | null;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "inicio.serie": {
        parameters: {
            query: {
                periodo: "7d" | "30d" | "12m";
                sucursal_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `SerieInicioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SerieInicioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "inventarioLote.index": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                /** @description Busca por código de lote. */
                q?: string;
                sort_field?: string;
                sort_order?: string;
                filtro_sucursal_id?: number;
                filtro_variante_id?: number;
                filtro_producto_id?: number;
                filtro_por_caducar?: boolean;
                filtro_caducados?: boolean;
                filtro_incluir_agotados?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `InventarioLoteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["InventarioLoteResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                ver: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "kardex.porVariante": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: number;
                            /** @enum {string} */
                            tipo: "entrada" | "salida";
                            cantidad: string;
                            /** @enum {string} */
                            motivo: "saldo_inicial" | "venta" | "compra" | "devolucion" | "merma" | "ajuste" | "apartado";
                            motivo_detalle: string | null;
                            sucursal_nombre: string;
                            lote_codigo: string | null;
                            usuario_nombre: string | null;
                            stock_antes: string;
                            stock_despues: string;
                            /** Format: date-time */
                            fecha: string;
                        }[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "licenciaLocal.activar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivarLicenciaRequest"];
            };
        };
        responses: {
            /** @description `LicenciaLocalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["LicenciaLocalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "licenciaLocal.show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `LicenciaLocalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["LicenciaLocalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "listaPrecio.index": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                sort_field?: "id" | "nombre" | "activo";
                sort_order?: "asc" | "desc";
                q?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ListaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: number;
                            filtros_aplicados: {
                                q: string;
                            };
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarListaPrecioRequest"];
            };
        };
        responses: {
            /** @description `ListaPrecioResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.disponibles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ListaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "listaPrecio.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ListaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "listaPrecio.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarListaPrecioRequest"];
            };
        };
        responses: {
            /** @description `ListaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ListaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "listaPrecio.guardarItem": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarListaPrecioItemRequest"];
            };
        };
        responses: {
            /** @description `ListaPrecioItemResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioItemResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.actualizarItem": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
                /** @description The item ID */
                item: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarListaPrecioItemRequest"];
            };
        };
        responses: {
            /** @description `ListaPrecioItemResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioItemResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.quitarItem": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
                /** @description The item ID */
                item: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "listaPrecio.asignarCliente": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AsignarListaPrecioClienteRequest"];
            };
        };
        responses: {
            /** @description `ListaPrecioClienteResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ListaPrecioClienteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "listaPrecio.quitarCliente": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The lista ID */
                lista: number;
                /** @description The asignacion ID */
                asignacion: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "metodoPago.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre. */
                q?: string;
                /** @description Nombre. */
                filtro_nombre?: string;
                /** @description Tipo de metodo de pago. */
                filtro_tipo?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Campo de orden: nombre o tipo. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `MetodoPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    } | {
                        data: {
                            id: number;
                            nombre: string;
                            /** @enum {string} */
                            tipo: "efectivo" | "tarjeta" | "transferencia" | "digital" | "otro";
                        }[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "metodoPago.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarMetodoPagoRequest"];
            };
        };
        responses: {
            /** @description `MetodoPagoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "metodoPago.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The metodo pago ID */
                metodoPago: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "metodoPago.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The metodo pago ID */
                metodoPago: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarMetodoPagoRequest"];
            };
        };
        responses: {
            /** @description `MetodoPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "metodoPago.ordenar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrdenarMetodosPagoRequest"];
            };
        };
        responses: {
            /** @description Array of `MetodoPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "metodoPago.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The metodo pago ID */
                metodoPago: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `MetodoPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetodoPagoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "motivoAjuste.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre. */
                q?: string;
                /** @description Lista plana de los activos, por nombre, para el selector. */
                solo_activos?: boolean;
                /** @description Nombre. */
                filtro_nombre?: string;
                /** @description ajuste o merma; vacio para todos. */
                filtro_tipo?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Campo de orden: nombre o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * @description Array of `MotivoAjusteResource`
             *
             *     Array of `MotivoAjusteResource`
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MotivoAjusteResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    } | {
                        data: components["schemas"]["MotivoAjusteResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "motivoAjuste.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarMotivoAjusteRequest"];
            };
        };
        responses: {
            /** @description `MotivoAjusteResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MotivoAjusteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "motivoAjuste.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The motivo ajuste ID */
                motivoAjuste: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `MotivoAjusteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MotivoAjusteResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "motivoAjuste.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The motivo ajuste ID */
                motivoAjuste: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarMotivoAjusteRequest"];
            };
        };
        responses: {
            /** @description `MotivoAjusteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MotivoAjusteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "motivoAjuste.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The motivo ajuste ID */
                motivoAjuste: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `MotivoAjusteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MotivoAjusteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "movimientoEfectivo.porCaja": {
        parameters: {
            query: {
                caja_sesion_id: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `MovimientoEfectivoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MovimientoEfectivoResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "movimientoEfectivo.store": {
        parameters: {
            query?: never;
            header: {
                /** @description Autorización si el solicitante no tiene caja.retirar. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarMovimientoEfectivoRequest"];
            };
        };
        responses: {
            /** @description `MovimientoEfectivoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MovimientoEfectivoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "movimientoEfectivo.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The movimiento ulid */
                movimiento: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `MovimientoEfectivoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MovimientoEfectivoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "movimientoEfectivo.anular": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                movimiento: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AnularMovimientoEfectivoRequest"];
            };
        };
        responses: {
            /** @description `MovimientoEfectivoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MovimientoEfectivoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "movimientoInventario.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarMovimientoRequest"];
            };
        };
        responses: {
            /** @description `MovimientoInventarioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MovimientoInventarioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "notaCredito.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por cliente o folio de la devolucion de origen. */
                q?: string;
                /** @description Campo de orden: id, monto_original, saldo_disponible o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Estado de la nota; vacio para todos. */
                filtro_estado?: string;
                /** @description Solo notas activas o usadas parcialmente con saldo. */
                filtro_con_saldo?: boolean;
                /** @description Solo notas expiradas o con fecha de expiracion pasada. */
                filtro_vencidas?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `NotaCreditoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotaCreditoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "notaCredito.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The nota credito ulid */
                notaCredito: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `NotaCreditoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotaCreditoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "notaCredito.activasPorCliente": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotaCreditoResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "passwordReset.cambiar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CambiarPasswordRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        status: "Contrasena actualizada.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "payroll.empleadosIndex": {
        parameters: {
            query?: {
                sort_field?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["EmpleadoResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "payroll.empleadosStore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearEmpleadoRequest"];
            };
        };
        responses: {
            /** @description `EmpleadoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["EmpleadoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "payroll.empleadosShow": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The empleado ID */
                empleado: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `EmpleadoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["EmpleadoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "payroll.nominasIndex": {
        parameters: {
            query?: {
                sort_field?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NominaResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "payroll.nominasShow": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The nomina ID */
                nomina: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `NominaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NominaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "payroll.nominasGenerar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GenerarNominaRequest"];
            };
        };
        responses: {
            /** @description `NominaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NominaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "payroll.nominasPagar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `NominaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NominaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "pedido.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por numero de pedido o cliente. */
                q?: string;
                /** @description Estado del pedido. */
                filtro_estado?: string;
                /** @description Repartidor. */
                filtro_repartidor_id?: number;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Numero de pedido. */
                filtro_numero_pedido?: string;
                /** @description Campo de orden. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PedidoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PedidoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "pedido.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearPedidoRequest"];
            };
        };
        responses: {
            /** @description `PedidoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PedidoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "pedido.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The pedido ID */
                pedido: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `PedidoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PedidoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "pedido.cambiarEstado": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CambiarEstadoPedidoRequest"];
            };
        };
        responses: {
            /** @description `PedidoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PedidoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "pedido.asignarRepartidor": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AsignarRepartidorRequest"];
            };
        };
        responses: {
            /** @description `PedidoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PedidoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "perfilGiro.catalogo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PerfilGiroResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PerfilGiroResource"][];
                        meta: {
                            actual: string | null;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "perfilGiro.update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AplicarPerfilGiroRequest"];
            };
        };
        responses: {
            /** @description `PerfilGiroResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PerfilGiroResource"];
                        meta: {
                            actual: string;
                            creados: {
                                atributos: number;
                                valores: number;
                                categorias: number;
                                unidades: number;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "permiso.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Permiso"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "pinSesion.guardar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarPinSesionRequest"];
            };
        };
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "pinSesion.bloquear": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "sesion.desbloquear": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DesbloquearSesionRequest"];
            };
        };
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "planPago.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por concepto o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: id, monto_total, fecha_inicio o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Ulid del cliente. */
                filtro_cliente_id?: string;
                /** @description Nombre del cliente. */
                filtro_cliente?: string;
                /** @description Solo planes con saldo pendiente. */
                filtro_con_saldo?: boolean;
                /** @description Solo planes con cuotas pendientes vencidas. */
                filtro_cuotas_vencidas?: boolean;
                /** @description Fecha de inicio desde. */
                filtro_fecha_inicio_desde?: string;
                /** @description Fecha de inicio hasta. */
                filtro_fecha_inicio_hasta?: string;
                /** @description Periodicidad del plan. */
                filtro_periodicidad?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PlanPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PlanPagoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "planPago.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The plan ulid */
                plan: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `PlanPagoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PlanPagoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "planPago.crearPlan": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The venta ulid */
                venta: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearPlanPagoRequest"];
            };
        };
        responses: {
            /** @description `PlanPagoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PlanPagoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "planPago.pagarCuota": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The plan ulid */
                plan: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PagarCuotaRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: string;
                            numero_cuota: number;
                            monto: string;
                            monto_capital: string;
                            monto_interes: string;
                            /** Format: date-time */
                            fecha_vencimiento: string;
                            /** Format: date-time */
                            fecha_pago: string | null;
                            /** @enum {string} */
                            estado: "pendiente" | "pagada" | "vencida";
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "precioEscalon.listar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PrecioEscalonResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrecioEscalonResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "precioEscalon.guardar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarEscalonesRequest"];
            };
        };
        responses: {
            /** @description Array of `PrecioEscalonResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrecioEscalonResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "presentacion.listar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PresentacionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PresentacionResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "presentacion.store": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarPresentacionRequest"];
            };
        };
        responses: {
            /** @description `PresentacionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PresentacionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "presentacion.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
                /** @description The presentacion ID */
                presentacion: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarPresentacionRequest"];
            };
        };
        responses: {
            /** @description `PresentacionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PresentacionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "presentacion.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
                /** @description The presentacion ID */
                presentacion: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "prestamo.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por referencia o proveedor. */
                q?: string;
                /** @description Campo de orden. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `PrestamoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrestamoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "prestamo.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearPrestamoRequest"];
            };
        };
        responses: {
            /** @description `PrestamoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrestamoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "prestamo.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The prestamo ID */
                prestamo: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `PrestamoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrestamoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "prestamo.registrarPago": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegistrarPagoPrestamoRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PrestamoPago"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.insumosIndex": {
        parameters: {
            query?: {
                sort_field?: string;
                /** @description Restringe el selector de insumos a los activos. */
                solo_activos?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["InsumoResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "produccion.insumosStore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearInsumoRequest"];
            };
        };
        responses: {
            /** @description `InsumoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["InsumoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.insumoStocks": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The insumo ID */
                insumo: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["InsumoStock"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "produccion.insumoStocksStore": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The insumo ID */
                insumo: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarInsumoStockRequest"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["InsumoStock"] | null;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.recetasIndex": {
        parameters: {
            query?: {
                sort_field?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RecetaResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "produccion.recetasStore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearRecetaRequest"];
            };
        };
        responses: {
            /** @description `RecetaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RecetaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.ordenesIndex": {
        parameters: {
            query?: {
                sort_field?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["OrdenProduccionResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "produccion.ordenesStore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearOrdenProduccionRequest"];
            };
        };
        responses: {
            /** @description `OrdenProduccionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["OrdenProduccionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.ordenesCambiarEstado": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The orden produccion ulid */
                ordenProduccion: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CambiarEstadoOrdenRequest"];
            };
        };
        responses: {
            /** @description `OrdenProduccionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Estado actualizado.";
                    } | {
                        data: components["schemas"]["OrdenProduccionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "produccion.transformacionesIndex": {
        parameters: {
            query?: {
                sort_field?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TransformacionResource"][];
                        meta: {
                            total: number;
                            permisos: {
                                [key: string]: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "produccion.transformacionStore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearTransformacionRequest"];
            };
        };
        responses: {
            /** @description `TransformacionResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TransformacionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "producto.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre, codigo de barras/SKU o atributo de la variante. */
                q?: string;
                /** @description Campo de orden: nombre, precio_venta, stock_total o created_at. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Nombre o valor de atributo de la variante. */
                filtro_nombre?: string;
                /** @description Activo (1) o inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Categoria del tenant. */
                filtro_categoria_id?: number;
                /** @description Departamento del tenant. */
                filtro_departamento_id?: number;
                /** @description Precio de venta minimo. */
                filtro_precio_venta_min?: number;
                /** @description Precio de venta maximo. */
                filtro_precio_venta_max?: number;
                /** @description Solo productos con existencia. */
                filtro_con_existencia?: boolean;
                /** @description Solo productos agotados. */
                filtro_agotados?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ProductoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "producto.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    nombre: string;
                    /** @enum {string} */
                    tipo?: "inventariable" | "servicio";
                    descripcion?: string | null;
                    categoria_id?: number | null;
                    departamento_id?: number | null;
                    precio_compra: number;
                    precio_venta?: number | null;
                    tasa_iva?: number | null;
                    exento_iva?: boolean;
                    imagen_url?: string | null;
                    no_resurtible?: boolean | null;
                    sin_descuento?: boolean | null;
                    maneja_lotes?: boolean;
                    dias_aviso_caducidad?: number | null;
                };
            };
        };
        responses: {
            /** @description `ProductoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "producto.rapido": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AltaRapidaProductoRequest"];
            };
        };
        responses: {
            /** @description `ProductoRapidoResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoRapidoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "producto.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                                /**
                                 * @description Gate del boton "Registrar compra" (ver CompraController)
                                 *     -- permiso dedicado, no inventario.crear: dar de alta un
                                 *     producto y meterle stock son acciones distintas.
                                 */
                                compras_crear: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "producto.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    nombre: string;
                    /** @enum {string} */
                    tipo?: "inventariable" | "servicio";
                    descripcion?: string | null;
                    categoria_id?: number | null;
                    departamento_id?: number | null;
                    precio_compra?: number;
                    precio_venta?: number | null;
                    tasa_iva?: number | null;
                    exento_iva?: boolean;
                    imagen_url?: string | null;
                    no_resurtible?: boolean | null;
                    sin_descuento?: boolean | null;
                    maneja_lotes?: boolean;
                    dias_aviso_caducidad?: number | null;
                };
            };
        };
        responses: {
            /** @description `ProductoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "producto.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ProductoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "productoVariante.store": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The producto ID */
                producto: number;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["GuardarProductoVarianteRequest"];
            };
        };
        responses: {
            /** @description `ProductoVarianteResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoVarianteResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "productoVariante.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["GuardarProductoVarianteRequest"];
            };
        };
        responses: {
            /** @description `ProductoVarianteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoVarianteResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "productoVariante.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The variante ID */
                variante: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ProductoVarianteResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProductoVarianteResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "proveedor.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por razon social, RFC o telefono. */
                q?: string;
                /** @description Activo (1), inactivo (0); vacio para todos. */
                filtro_activo?: string;
                /** @description Campo de orden: razon_social. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * @description Array of `ProveedorResource`
             *
             *     Array of `ProveedorResource`
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProveedorResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: string[];
                        };
                    } | {
                        data: components["schemas"]["ProveedorResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "proveedor.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearProveedorRequest"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: number;
                            razon_social: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "proveedor.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The proveedor ID */
                proveedor: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ProveedorResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ProveedorResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "reglaPrecio.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre. */
                q?: string;
                /** @description Nombre. */
                filtro_nombre?: string;
                /** @description Tipo de regla. */
                filtro_tipo?: string;
                /** @description Activa (1), inactiva (0); vacio para todas. */
                filtro_activo?: string;
                /** @description vigentes, vencidos o futuros. */
                filtro_vigencia?: string;
                /** @description Categoria. */
                filtro_categoria_id?: number;
                /** @description Campo de orden. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `ReglaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ReglaPrecioResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "reglaPrecio.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarReglaPrecioRequest"];
            };
        };
        responses: {
            /** @description `ReglaPrecioResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ReglaPrecioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "reglaPrecio.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The regla ID */
                regla: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ReglaPrecioResource"] & Record<string, never>;
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "reglaPrecio.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The regla ID */
                regla: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarReglaPrecioRequest"];
            };
        };
        responses: {
            /** @description `ReglaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ReglaPrecioResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "reglaPrecio.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The regla ID */
                regla: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ReglaPrecioResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ReglaPrecioResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "rol.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `RolResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RolResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "rol.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarRolRequest"];
            };
        };
        responses: {
            /** @description `RolResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RolResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "rol.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The rol ID */
                rol: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RolResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "rol.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The rol ID */
                rol: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarRolRequest"];
            };
        };
        responses: {
            /** @description `RolResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RolResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "rol.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The rol ID */
                rol: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: null;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "sesion.show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `SesionResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SesionResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "sesion.terminales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `TerminalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TerminalResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "sesion.elegirTerminal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ElegirTerminalRequest"];
            };
        };
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            /** @description An error */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example
                         */
                        message: string;
                    };
                };
            };
            422: components["responses"]["ValidationException"];
        };
    };
    "sucursal.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Sucursal"][];
                        meta: {
                            limite: {
                                maximo: string | number;
                                uso: number;
                            } | null;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "sucursalAdministracion.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarSucursalRequest"];
            };
        };
        responses: {
            /** @description `SucursalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "sucursalAdministracion.adminIndex": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `SucursalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                ver: boolean;
                            };
                            limite: {
                                maximo: string | number;
                                uso: number;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description An error */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example
                         */
                        message: string;
                    };
                };
            };
        };
    };
    "sucursalAdministracion.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The sucursal ID */
                sucursal: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `SucursalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "sucursalAdministracion.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The sucursal ID */
                sucursal: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarSucursalRequest"];
            };
        };
        responses: {
            /** @description `SucursalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "sucursalAdministracion.estado": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The sucursal ID */
                sucursal: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CambiarEstadoSucursalRequest"];
            };
        };
        responses: {
            /** @description `SucursalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "terminal.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `TerminalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TerminalResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                administrar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "terminal.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarTerminalRequest"];
            };
        };
        responses: {
            /** @description `TerminalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TerminalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description An error */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example
                         */
                        message: string;
                    };
                };
            };
            422: components["responses"]["ValidationException"];
        };
    };
    "terminal.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `TerminalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TerminalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "terminal.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarTerminalRequest"];
            };
        };
        responses: {
            /** @description `TerminalResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TerminalResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "terminal.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The terminal ID */
                terminal: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "traspaso.index": {
        parameters: {
            query?: {
                page?: number;
                rows?: number;
                q?: string;
                sort_field?: string;
                sort_order?: string;
                filtro_estado?: string;
                filtro_sucursal_origen_id?: number;
                filtro_sucursal_destino_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `TraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TraspasoResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                ver: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "traspaso.store": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EnviarTraspasoRequest"];
            };
        };
        responses: {
            /** @description `TraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TraspasoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "traspaso.sucursales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `SucursalTraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["SucursalTraspasoResource"][];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "traspaso.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The traspaso ulid */
                traspaso: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `TraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TraspasoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "traspaso.impreso": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The traspaso ulid */
                traspaso: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `ImpresoTraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ImpresoTraspasoResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "traspaso.recibir": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The traspaso ulid */
                traspaso: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecibirTraspasoRequest"];
            };
        };
        responses: {
            /** @description `TraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TraspasoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "traspaso.cancelar": {
        parameters: {
            query?: never;
            header: {
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The traspaso ulid */
                traspaso: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `TraspasoResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["TraspasoResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "twoFactor.setup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        secret: string;
                        otpauth_url: string;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description An error */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example La autenticacion en dos pasos ya esta configurada.
                         */
                        message: string;
                    };
                };
            };
        };
    };
    "twoFactor.confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfirmTwoFactorRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        user: components["schemas"]["UsuarioResource"];
                        recovery_codes: string[];
                    };
                };
            };
            /** @description An error */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example Primero solicita el codigo QR.
                         */
                        message: string;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "unidadMedida.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por nombre o abreviatura. */
                q?: string;
                /** @description Tipo: entero o fraccionario. */
                filtro_tipo?: string;
                /** @description Activo (1), inactivo (0); vacio para todas. */
                filtro_activo?: string;
                /** @description Campo de orden. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `UnidadMedidaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UnidadMedidaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: string[];
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "unidadMedida.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarUnidadMedidaRequest"];
            };
        };
        responses: {
            /** @description `UnidadMedidaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UnidadMedidaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "unidadMedida.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuardarUnidadMedidaRequest"];
            };
        };
        responses: {
            /** @description `UnidadMedidaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UnidadMedidaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "unidadMedida.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        message: "Unidad de medida eliminada correctamente.";
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "usuario.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `UsuarioAdminResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "usuario.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    nombre: string;
                    apellido?: string | null;
                    alias?: string | null;
                    /** Format: email */
                    correo: string;
                    password: string;
                    telefono?: string | null;
                    sucursal_id?: number | null;
                    /**
                     * @description Todo usuario de un tenant tiene al menos un rol: sin rol entra pero no ve nada.
                     *     En edicion es parcial: si `roles` no llega, conserva los actuales.
                     */
                    roles: number[];
                };
            };
        };
        responses: {
            /** @description `UsuarioAdminResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "usuario.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The usuario ID */
                usuario: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"];
                        meta: {
                            permisos: {
                                crear: boolean;
                                editar: boolean;
                                eliminar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "usuario.update": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The usuario ID */
                usuario: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    nombre: string;
                    apellido?: string | null;
                    alias?: string | null;
                    /** Format: email */
                    correo: string;
                    password?: string | null;
                    telefono?: string | null;
                    sucursal_id?: number | null;
                    /**
                     * @description Todo usuario de un tenant tiene al menos un rol: sin rol entra pero no ve nada.
                     *     En edicion es parcial: si `roles` no llega, conserva los actuales.
                     */
                    roles?: number[];
                };
            };
        };
        responses: {
            /** @description `UsuarioAdminResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "usuario.desactivar": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The usuario ID */
                usuario: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `UsuarioAdminResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "usuario.desactivarDosFactor": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The usuario ID */
                usuario: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `UsuarioAdminResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["UsuarioAdminResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description An error */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example La autenticacion en dos pasos es obligatoria para el rol de este usuario.
                         */
                        message: string;
                    };
                };
            };
            404: components["responses"]["ModelNotFoundException"];
            /** @description An error */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example Este usuario no tiene la autenticacion en dos pasos activada.
                         */
                        message: string;
                    };
                };
            };
        };
    };
    "venta.porCliente": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The cliente ulid */
                cliente: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: string;
                            folio: string;
                            fecha: string;
                            total: string;
                            /** @enum {string} */
                            estado: "completada" | "anulada";
                            es_venta_sombra: boolean;
                        }[];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "venta.index": {
        parameters: {
            query?: {
                /** @description Pagina solicitada. */
                page?: number;
                /** @description Filas por pagina (1 a 100). */
                rows?: number;
                /** @description Busca por folio o nombre del cliente. */
                q?: string;
                /** @description Campo de orden: fecha o total. */
                sort_field?: string;
                /** @description Direccion del orden: asc o desc. */
                sort_order?: string;
                /** @description Nombre del cliente. */
                filtro_cliente?: string;
                /** @description Folio exacto de la venta. */
                filtro_folio?: string;
                /** @description Estado de la venta: completada o anulada. */
                filtro_estado?: string;
                /** @description Fecha de la venta desde. */
                filtro_fecha_desde?: string;
                /** @description Fecha de la venta hasta. */
                filtro_fecha_hasta?: string;
                /** @description Total minimo. */
                filtro_total_min?: number;
                /** @description Total maximo. */
                filtro_total_max?: number;
                /** @description Metodo de pago del tenant. */
                filtro_metodo_pago_id?: number;
                /** @description Sucursal visible para quien tiene sucursales.todas. */
                filtro_sucursal_id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `VentaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: {
                                anular: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "venta.store": {
        parameters: {
            query?: never;
            header: {
                /** @description Hasta dos tokens opacos de supervisor, separados por coma y emitidos para acciones distintas. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrearVentaRequest"];
            };
        };
        responses: {
            /** @description `VentaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "venta.cotizar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CotizarVentaRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            items: components["schemas"]["CotizacionVentaLineaResource"][];
                            subtotal: string;
                            impuesto: string;
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
            /** @description An error */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /**
                         * @description Error overview.
                         * @example
                         */
                        message: string;
                    };
                };
            };
        };
    };
    "venta.reporte": {
        parameters: {
            query?: {
                sucursal_id?: number;
                fecha_desde?: string;
                fecha_hasta?: string;
                page?: number;
                rows?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            total_ventas: string;
                            numero_ventas: number;
                            ticket_promedio: string;
                            por_sucursal: {
                                sucursal_id: number;
                                sucursal_nombre: string | null;
                                total: string;
                                numero_ventas: number;
                            }[];
                            por_metodo_pago: {
                                metodo_pago_id: number;
                                metodo_pago_nombre: string | null;
                                total: string;
                            }[];
                            top_productos: {
                                variante_id: number;
                                producto_nombre: string | null;
                                nombre: string | null;
                                cantidad_vendida: string;
                                total_vendido: string;
                            }[];
                            periodo: {
                                desde: string;
                                hasta: string;
                                zona_horaria: string;
                            };
                            sucursal_id: number | null;
                            totales: {
                                vendido: string;
                                tickets: number;
                                ticket_promedio: string;
                                mercancia_devuelta_simple: string;
                                mercancia_recibida_en_cambios: string;
                                mercancia_entregada_en_cambios: string;
                                ventas_netas_comerciales: string;
                            };
                            por_dia: {
                                fecha: string;
                                vendido: string;
                                ventas_netas_comerciales: string;
                            }[];
                            ranking_variantes: {
                                unidad: {
                                    id: number;
                                    nombre: string | null;
                                };
                                variantes: string;
                            }[];
                            detalle: {
                                /** @enum {string} */
                                tipo: "venta" | "devolucion" | "cambio";
                                folio: string | null;
                                fecha: string;
                                importe_comercial: string;
                            }[];
                            rentabilidad?: {
                                ingreso_sin_iva: string;
                                costo_neto_ventas: string;
                                utilidad_bruta: string;
                                margen_porcentaje: string | null;
                                merma: string;
                                resultado_despues_merma: string;
                                lineas_sin_costo: number;
                            };
                        };
                        meta: {
                            page: number;
                            rows: number;
                            total: number;
                            filtros_aplicados: {
                                sucursal_id: number | null;
                            };
                            permisos: {
                                exportar: boolean;
                            };
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "venta.exportar": {
        parameters: {
            query?: {
                sucursal_id?: number;
                fecha_desde?: string;
                fecha_hasta?: string;
                page?: number;
                rows?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Archivo CSV del reporte */
            200: {
                headers: {
                    /** @example attachment; filename=.csv */
                    "Content-Disposition": string;
                    [name: string]: unknown;
                };
                content: {
                    "text/csv; charset=UTF-8": string;
                };
            };
            401: components["responses"]["AuthenticationException"];
            /** @description Falta el permiso de lectura o reportes.exportar */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        error_code: string;
                    };
                };
            };
            /** @description Filtros inválidos o más de 10 000 filas */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        message: string;
                        /** @constant */
                        error_code: "reporte_exportacion_limite";
                        limite: number;
                    } | {
                        message: string;
                        errors: {
                            [key: string]: string[];
                        };
                    };
                };
            };
        };
    };
    "venta.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The venta ulid */
                venta: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `VentaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
        };
    };
    "venta.anular": {
        parameters: {
            query?: never;
            header: {
                /** @description Token opaco de supervisor para la operación autorizada. */
                "X-Autorizacion-Supervisor"?: string;
                /** @description ULID obligatorio. Repetir la misma operación conserva la respuesta durante 24 horas. Una carga diferente con la misma llave devuelve 409. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description The venta ulid */
                venta: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AnularVentaRequest"];
            };
        };
        responses: {
            /** @description `VentaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaResource"] & Record<string, never>;
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            404: components["responses"]["ModelNotFoundException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "ventaSuspendida.index": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Array of `VentaSuspendidaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaSuspendidaResource"][];
                        meta: {
                            total: number;
                            page: number;
                            rows: unknown;
                            filtros_aplicados: Record<string, never>;
                            permisos: string[];
                        };
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "ventaSuspendida.store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SuspenderVentaRequest"];
            };
        };
        responses: {
            /** @description `VentaSuspendidaResource` */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaSuspendidaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
            422: components["responses"]["ValidationException"];
        };
    };
    "ventaSuspendida.show": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                suspendida: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `VentaSuspendidaResource` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["VentaSuspendidaResource"];
                    };
                };
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
    "ventaSuspendida.destroy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                suspendida: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AuthenticationException"];
        };
    };
}
