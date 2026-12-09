import { inject } from '@angular/core';
import { GiftCardService } from '@nianva/domain-gift-cards';
import { SesionActualService } from '@nianva/domain-sesion';
import { Route, Router, UrlSegment, UrlSegmentGroup, UrlTree } from '@angular/router';

import { authGuard, capacidadGuard, requiereSesionGuard } from './auth/auth.guard';
import { BUSCADOR_CLIENTE, BUSCADOR_INSUMO, BUSCADOR_VARIANTE_DE_PRODUCTO } from './core/buscadores-entidad.tokens';
import { ClienteActivoBuscadorService } from './modules/crm/cliente-activo-buscador.service';
import { CONSULTA_SALDO_GIFT_CARD } from './modules/tpv/consulta-saldo-gift-card.token';
import { ITEM_FUNCION_NO_INCLUIDA } from './modules/modules.config';
import { atributosDeVarianteResolver } from './modules/inventario/atributos-de-variante.resolver';

import { VariantesActivasDeProductoBuscadorService } from './modules/inventario/variantes-de-producto-buscador.service';

import { InsumoActivoBuscadorService } from './modules/produccion/insumo-buscador.service';

const proveedorVariantesActivas = {
  provide: BUSCADOR_VARIANTE_DE_PRODUCTO,
  useExisting: VariantesActivasDeProductoBuscadorService,
};

const proveedorSaldoGiftCard = {
  provide: CONSULTA_SALDO_GIFT_CARD,
  useExisting: GiftCardService,
};

/**
 * Cada modulo se carga con loadComponent (import() dinamico con ruta
 * ESTATICA -- no generada por string interpolation, para que esbuild
 * pueda separar cada uno en su propio chunk en build time). El bundle de
 * un modulo no se descarga hasta que el usuario navega a esa ruta -- ver
 * README de frontend/ para como se verifico contra el output real del
 * build de produccion.
 *
 * Login/2FA/reset de password son hermanas del shell, NO hijas -- viven
 * fuera de authGuard a proposito, para que nunca se monte el sidebar
 * mientras se resuelven.
 */
export const appRoutes: Route[] = [
  {
    path: 'login',
    title: 'Iniciar sesión',
    loadComponent: () => import('./auth/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'two-factor/verify',
    title: 'Verificación en dos pasos',
    loadComponent: () =>
      import('./auth/pages/two-factor-verify/two-factor-verify.component').then((m) => m.TwoFactorVerifyComponent),
  },
  {
    path: 'two-factor/setup',
    title: 'Configurar 2FA',
    // requiereSesionGuard (no authGuard): un admin sin 2FA SI tiene sesion,
    // authGuard lo mandaria de vuelta aqui mismo en un bucle infinito.
    canActivate: [requiereSesionGuard],
    loadComponent: () =>
      import('./auth/pages/two-factor-setup/two-factor-setup.component').then((m) => m.TwoFactorSetupComponent),
  },
  {
    path: 'forgot-password',
    title: 'Recuperar contraseña',
    loadComponent: () =>
      import('./auth/pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    title: 'Nueva contraseña',
    loadComponent: () =>
      import('./auth/pages/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'tpv/venta',
    canActivate: [authGuard],
    canActivateChild: [capacidadGuard],
    // Las operaciones nuevas solo ofrecen clientes activos. El buscador global incluye el historial.
    providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }, proveedorSaldoGiftCard, proveedorVariantesActivas],
    loadComponent: () =>
      import('./modules/tpv/espacio-venta/espacio-venta-layout.component').then((m) => m.EspacioVentaLayoutComponent),
    children: [
      {
        path: '',
        data: { breadcrumb: 'Venta' },
        loadComponent: () => import('./modules/tpv/pages/venta/venta.component').then((m) => m.VentaComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [capacidadGuard],
    loadComponent: () => import('./shell/shell-layout/shell-layout.component').then((m) => m.ShellLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'nucleo' },
      {
        path: ITEM_FUNCION_NO_INCLUIDA.path,
        data: { breadcrumb: ITEM_FUNCION_NO_INCLUIDA.label },
        loadComponent: () => import('./shell/funcion-no-incluida.component').then((m) => m.FuncionNoIncluidaComponent),
      },
      {
        path: 'nucleo',
        data: { breadcrumb: 'Inicio' },
        loadComponent: () => import('./modules/nucleo/pages/inicio/inicio.component').then((m) => m.InicioComponent),
      },
      {
        path: 'metodos-pago',
        data: { breadcrumb: 'Métodos de pago' },
        children: [
          {
            path: '',
            data: { breadcrumb: null },
            loadComponent: () =>
              import('./modules/administracion/pages/metodos-pago-list/metodos-pago-list.component').then(
                (m) => m.MetodosPagoListComponent,
              ),
          },
          {
            // Ruta estatica ANTES de metodos-pago/:id -- si no, el router la
            // interpretaria como una busqueda de metodo de pago con id="nuevo".
            path: 'nuevo',
            title: 'Nuevo método de pago',
            data: { breadcrumb: 'Nuevo método de pago' },
            loadComponent: () =>
              import('./modules/administracion/pages/metodos-pago-registro/metodos-pago-registro.component').then(
                (m) => m.MetodosPagoRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de método de pago',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/administracion/pages/metodos-pago-registro/metodos-pago-registro.component').then(
                (m) => m.MetodosPagoRegistroComponent,
              ),
          },
        ],
      },
      {
        path: 'usuarios',
        data: { breadcrumb: 'Usuarios' },
        children: [
          {
            path: '',
            data: { breadcrumb: null },
            loadComponent: () =>
              import('./modules/administracion/pages/usuarios-list/usuarios-list.component').then(
                (m) => m.UsuariosListComponent,
              ),
          },
          {
            // Ruta estatica ANTES de usuarios/:id -- si no, el router la
            // interpretaria como una busqueda de usuario con id="nuevo".
            path: 'nuevo',
            title: 'Nuevo usuario',
            data: { breadcrumb: 'Nuevo usuario' },
            loadComponent: () =>
              import('./modules/administracion/pages/usuarios-registro/usuarios-registro.component').then(
                (m) => m.UsuariosRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de usuario',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/administracion/pages/usuarios-registro/usuarios-registro.component').then(
                (m) => m.UsuariosRegistroComponent,
              ),
          },
        ],
      },
      {
        path: 'roles',
        data: { breadcrumb: 'Roles' },
        children: [
          {
            path: '',
            data: { breadcrumb: null },
            loadComponent: () =>
              import('./modules/administracion/pages/roles-list/roles-list.component').then((m) => m.RolesListComponent),
          },
          {
            // Ruta estatica ANTES de roles/:id -- mismo motivo que usuarios/nuevo.
            path: 'nuevo',
            title: 'Nuevo rol',
            data: { breadcrumb: 'Nuevo rol' },
            loadComponent: () =>
              import('./modules/administracion/pages/roles-registro/roles-registro.component').then((m) => m.RolesRegistroComponent),
          },
          {
            path: ':id',
            title: 'Detalle de rol',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/administracion/pages/roles-registro/roles-registro.component').then((m) => m.RolesRegistroComponent),
          },
        ],
      },
      {
        path: 'auditoria',
        data: { breadcrumb: 'Auditoría' },
        loadComponent: () =>
          import('./modules/auditoria/pages/auditoria-global/auditoria-global.component').then(
            (m) => m.AuditoriaGlobalComponent,
          ),
      },
      {
        path: 'inventario',
        data: { breadcrumb: 'Inventario' },
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'productos' },
          {
            path: 'importar',
            title: 'Importar catálogo',
            data: { breadcrumb: 'Importar catálogo' },
            canActivate: [() => inject(SesionActualService).visible('inventario.crear', undefined, 'catalogo')
              || inject(Router).createUrlTree(['/inventario/productos'])],
            loadComponent: () => import('./modules/inventario/importacion/importacion-catalogo.component')
              .then((m) => m.ImportacionCatalogoComponent),
          },
          {
            path: 'etiquetas',
            data: { breadcrumb: 'Etiquetas' },
            loadComponent: () => import('./modules/inventario/etiquetas/etiquetas-inventario.component')
              .then((m) => m.EtiquetasInventarioComponent),
          },
          {
            path: 'conteos',
            data: { breadcrumb: 'Conteos físicos' },
            children: [
              {
                path: '',
                loadComponent: () => import('./modules/inventario/pages/conteos-listado/conteos-listado.component')
                  .then((m) => m.ConteosListadoComponent),
              },
              {
                path: 'nuevo',
                data: { breadcrumb: 'Nuevo conteo' },
                loadComponent: () => import('./modules/inventario/conteos/conteo-registro.component')
                  .then((m) => m.ConteoRegistroComponent),
              },
              {
                path: ':id',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () => import('./modules/inventario/conteos/conteo-registro.component')
                  .then((m) => m.ConteoRegistroComponent),
              },
            ],
          },
          {
            // C4: traspasos entre sucursales; el servidor exige la concesión multisucursal.
            path: 'traspasos',
            data: { breadcrumb: 'Traspasos' },
            children: [
              {
                path: '',
                loadComponent: () => import('./modules/inventario/pages/traspasos-listado/traspasos-listado.component')
                  .then((m) => m.TraspasosListadoComponent),
              },
              {
                path: 'nuevo',
                data: { breadcrumb: 'Nuevo traspaso' },
                loadComponent: () => import('./modules/inventario/traspasos/traspaso-registro.component')
                  .then((m) => m.TraspasoRegistroComponent),
              },
              {
                path: ':id',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () => import('./modules/inventario/traspasos/traspaso-registro.component')
                  .then((m) => m.TraspasoRegistroComponent),
              },
            ],
          },
          {
            path: 'lotes',
            data: { breadcrumb: 'Lotes y caducidad' },
            loadComponent: () => import('./modules/inventario/pages/lotes-listado/lotes-listado.component')
              .then(m => m.LotesListadoComponent),
          },
          {
            // D28: catálogo de motivos del movimiento manual.
            path: 'motivos-ajuste',
            data: { breadcrumb: 'Motivos de ajuste' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () => import('./modules/inventario/pages/motivos-ajuste-listado/motivos-ajuste-listado.component')
                  .then((m) => m.MotivosAjusteListadoComponent),
              },
              {
                // Ruta estatica ANTES de motivos-ajuste/:id -- mismo motivo que productos/nuevo.
                path: 'nuevo',
                title: 'Nuevo motivo de ajuste',
                data: { breadcrumb: 'Nuevo motivo' },
                // Crear pide inventario.editar, como la ruta del servidor.
                canActivate: [() => inject(SesionActualService).visible('inventario.editar', undefined, 'inventario')
                  || inject(Router).createUrlTree(['/inventario/motivos-ajuste'])],
                loadComponent: () => import('./modules/inventario/pages/motivos-ajuste-registro/motivos-ajuste-registro.component')
                  .then((m) => m.MotivosAjusteRegistroComponent),
              },
              {
                path: ':id',
                title: 'Detalle de motivo de ajuste',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () => import('./modules/inventario/pages/motivos-ajuste-registro/motivos-ajuste-registro.component')
                  .then((m) => m.MotivosAjusteRegistroComponent),
              },
            ],
          },
          {
            path: 'productos',
            data: { breadcrumb: 'Productos' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/inventario/pages/productos-list/productos-list.component').then(
                    (m) => m.ProductosListComponent,
                  ),
              },
              {
                // Ruta estatica ANTES de productos/:id -- si no, el router la
                // interpretaria como una busqueda de producto con id="nuevo".
                path: 'nuevo',
                title: 'Nuevo producto',
                data: { breadcrumb: 'Nuevo producto' },
                loadComponent: () =>
                  import('./modules/inventario/pages/productos-registro/productos-registro.component').then(
                    (m) => m.ProductosRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de producto',
                data: { breadcrumb: 'Detalle' },
                resolve: { atributos: atributosDeVarianteResolver },
                loadComponent: () =>
                  import('./modules/inventario/pages/productos-registro/productos-registro.component').then(
                    (m) => m.ProductosRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: 'categorias',
            data: { breadcrumb: 'Categorías' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/inventario/pages/categorias-list/categorias-list.component').then(
                    (m) => m.CategoriasListComponent,
                  ),
              },
              {
                // Ruta estatica ANTES de categorias/:id -- mismo motivo que productos/nuevo.
                path: 'nuevo',
                title: 'Nueva categoría',
                data: { breadcrumb: 'Nueva categoría' },
                loadComponent: () =>
                  import('./modules/inventario/pages/categorias-registro/categorias-registro.component').then(
                    (m) => m.CategoriasRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de categoría',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/inventario/pages/categorias-registro/categorias-registro.component').then(
                    (m) => m.CategoriasRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: 'departamentos',
            data: { breadcrumb: 'Departamentos' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/inventario/pages/departamentos-list/departamentos-list.component').then(
                    (m) => m.DepartamentosListComponent,
                  ),
              },
              {
                // Ruta estatica ANTES de departamentos/:id -- mismo motivo que productos/nuevo.
                path: 'nuevo',
                title: 'Nuevo departamento',
                data: { breadcrumb: 'Nuevo departamento' },
                loadComponent: () =>
                  import('./modules/inventario/pages/departamentos-registro/departamentos-registro.component').then(
                    (m) => m.DepartamentosRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de departamento',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/inventario/pages/departamentos-registro/departamentos-registro.component').then(
                    (m) => m.DepartamentosRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: 'atributos',
            data: { breadcrumb: 'Atributos' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/inventario/pages/atributos-listado/atributos-listado.component').then(
                    (m) => m.AtributosListadoComponent,
                  ),
              },
              {
                // Ruta estatica ANTES de atributos/:id -- mismo motivo que productos/nuevo.
                path: 'nuevo',
                title: 'Nuevo atributo',
                data: { breadcrumb: 'Nuevo atributo' },
                loadComponent: () =>
                  import('./modules/inventario/pages/atributo-registro/atributo-registro.component').then(
                    (m) => m.AtributoRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de atributo',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/inventario/pages/atributo-registro/atributo-registro.component').then(
                    (m) => m.AtributoRegistroComponent,
                  ),
              },
            ],
          },
        ],
      },
      {
        path: 'precios',
        data: { breadcrumb: 'Precios y promociones' },
        children: [
          {
            path: 'listas',
            data: { breadcrumb: 'Listas de precio' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/precios/pages/listas-precio-listado/listas-precio-listado.component').then(
                    (m) => m.ListasPrecioListadoComponent,
                  ),
              },
              {
                path: 'nuevo',
                title: 'Nueva lista de precio',
                data: { breadcrumb: 'Nueva lista de precio' },
                loadComponent: () =>
                  import('./modules/precios/pages/lista-precio-registro/lista-precio-registro.component').then(
                    (m) => m.ListaPrecioRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Lista de precio',
                providers: [proveedorVariantesActivas, { provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }],
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/precios/pages/lista-precio-registro/lista-precio-registro.component').then(
                    (m) => m.ListaPrecioRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: 'reglas',
            data: { breadcrumb: 'Reglas de precio' },
            children: [
              {
                // El listado vive en una pestaña de /precios; esta ruta solo da destino a la miga.
                path: '',
                pathMatch: 'full',
                redirectTo: '/precios',
              },
              {
                // Ruta estatica ANTES de reglas/:id -- si no, el router la
                // interpretaria como una busqueda de regla con id="nuevo".
                path: 'nuevo',
                title: 'Nueva regla de precio',
                data: { breadcrumb: 'Nueva regla de precio' },
                loadComponent: () =>
                  import('./modules/precios/pages/reglas-precio-registro/reglas-precio-registro.component').then(
                    (m) => m.ReglasPrecioRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de regla de precio',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/precios/pages/reglas-precio-registro/reglas-precio-registro.component').then(
                    (m) => m.ReglasPrecioRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: 'cupones',
            data: { breadcrumb: 'Cupones' },
            children: [
              {
                // El listado vive en una pestaña de /precios; esta ruta solo da destino a la miga.
                path: '',
                pathMatch: 'full',
                redirectTo: '/precios',
              },
              {
                // Ruta estatica ANTES de cupones/:id -- mismo motivo que reglas/nuevo.
                path: 'nuevo',
                title: 'Nuevo cupón',
                data: { breadcrumb: 'Nuevo cupón' },
                loadComponent: () =>
                  import('./modules/precios/pages/cupones-registro/cupones-registro.component').then(
                    (m) => m.CuponesRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de cupón',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/precios/pages/cupones-registro/cupones-registro.component').then(
                    (m) => m.CuponesRegistroComponent,
                  ),
              },
            ],
          },
          {
            path: '',
            loadComponent: () =>
              import('./modules/precios/pages/precios/precios.component').then((m) => m.PreciosComponent),
          },
        ],
      },
      {
        path: 'crm',
        data: { breadcrumb: 'CRM' },
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'clientes' },
          {
            path: 'clientes',
            data: { breadcrumb: 'Clientes' },
            children: [
              {
                path: '',
                data: { breadcrumb: null },
                loadComponent: () =>
                  import('./modules/crm/pages/clientes-list/clientes-list.component').then((m) => m.ClientesListComponent),
              },
              {
                // Ruta estatica ANTES de clientes/:id -- si no, el router la
                // interpretaria como una busqueda de cliente con id="nuevo".
                // Correccion UI-20: con las rutas anidadas, el path ahora es 'nuevo'.
                path: 'nuevo',
                title: 'Nuevo cliente',
                data: { breadcrumb: 'Nuevo cliente' },
                loadComponent: () =>
                  import('./modules/crm/pages/clientes-registro/clientes-registro.component').then(
                    (m) => m.ClientesRegistroComponent,
                  ),
              },
              {
                path: ':id',
                title: 'Detalle de cliente',
                data: { breadcrumb: 'Detalle' },
                loadComponent: () =>
                  import('./modules/crm/pages/clientes-registro/clientes-registro.component').then(
                    (m) => m.ClientesRegistroComponent,
                  ),
              },
            ],
          },
        ],
      },
      {
        path: 'tpv',
        data: { breadcrumb: 'TPV / Ventas' },
        children: [
          { path: '', pathMatch: 'full', redirectTo: '/tpv/venta' },
          {
            // Compatibilidad de registro (UI-08): la ruta real y el marco propio viven en el
            // primer nivel; esta entrada conserva la pantalla declarada para el registro y los
            // titulos. El primer nivel gana al navegar.
            path: 'venta',
            // Las operaciones nuevas solo ofrecen clientes activos. El buscador global incluye el historial.
            providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }, proveedorSaldoGiftCard, proveedorVariantesActivas],
            data: { breadcrumb: 'Venta' },
            loadComponent: () => import('./modules/tpv/pages/venta/venta.component').then((m) => m.VentaComponent),
          },
          {
            path: 'cortes',
            data: { breadcrumb: 'Cortes de caja' },
            loadComponent: () => import('./modules/tpv/pages/cortes-listado/cortes-listado.component').then((m) => m.CortesListadoComponent),
          },
          {
            path: 'cortes/:id',
            data: { breadcrumb: 'Detalle de corte' },
            loadComponent: () => import('./modules/tpv/cortes/corte-detalle.component').then((m) => m.CorteDetalleComponent),
          },
          {
            path: 'caja',
            data: { breadcrumb: 'Caja' },
            loadComponent: () => import('./modules/tpv/pages/caja/caja.component').then((m) => m.CajaComponent),
          },
          {
            path: 'caja/remotas',
            data: { breadcrumb: 'Cierre remoto de caja' },
            loadComponent: () => import('./modules/tpv/pages/caja/cajas-remotas.component').then((m) => m.CajasRemotasComponent),
          },
          {
            path: 'caja/consolidado',
            data: { breadcrumb: 'Consolidado de caja' },
            loadComponent: () => import('./modules/tpv/pages/caja/consolidado-caja.component').then((m) => m.ConsolidadoCajaComponent),
          },
          {
            path: 'ventas',
            data: { breadcrumb: 'Ventas' },
            loadComponent: () =>
              import('./modules/tpv/pages/ventas-list/ventas-list.component').then((m) => m.VentasListComponent),
          },
          {
            path: 'ventas/:id',
            title: 'Detalle de venta',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/tpv/pages/venta-detalle/venta-detalle.component').then((m) => m.VentaDetalleComponent),
          },
        ],
      },
      {
        path: 'apartados',
        data: { breadcrumb: 'Apartados' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/apartados/pages/apartados-list/apartados-list.component').then(
                (m) => m.ApartadosListComponent,
              ),
          },
          {
            path: 'nuevo',
            // Las operaciones nuevas solo ofrecen clientes activos. El buscador global incluye el historial.
            providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }, proveedorVariantesActivas],
            title: 'Nuevo apartado',
            data: { breadcrumb: 'Nuevo apartado' },
            loadComponent: () =>
              import('./modules/apartados/pages/apartados-registro/apartados-registro.component').then(
                (m) => m.ApartadosRegistroComponent,
              ),
          },
          {
            path: ':id',
            // Las operaciones nuevas solo ofrecen clientes activos. El buscador global incluye el historial.
            providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }],
            title: 'Detalle de apartado',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/apartados/pages/apartados-registro/apartados-registro.component').then(
                (m) => m.ApartadosRegistroComponent,
              ),
          },
        ],
      },
      {
        path: 'devoluciones',
        data: { breadcrumb: 'Devoluciones' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/devoluciones/pages/devoluciones-list/devoluciones-list.component').then(
                (m) => m.DevolucionesListComponent,
              ),
          },
          {
            // Ruta anterior conservada para enlaces guardados; la forma de texto conserva query params.
            path: 'nueva',
            redirectTo: 'nuevo',
            pathMatch: 'full',
          },
          {
            path: 'nuevo',
            title: 'Nueva devolución',
            data: { breadcrumb: 'Nueva devolución' },
            loadComponent: () =>
              import('./modules/devoluciones/pages/devoluciones-registro/devoluciones-registro.component').then(
                (m) => m.DevolucionesRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de devolución',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/devoluciones/pages/devoluciones-registro/devoluciones-registro.component').then(
                (m) => m.DevolucionesRegistroComponent,
              ),
          },
        ],
      },
      {
        // Sin pantalla propia (ver el reporte del modulo Gastos): vive
        // dentro de la vista de caja de TPV. Ya no tiene entrada en el
        // menu (UI-08: Caja y Gastos eran la misma pantalla con dos
        // nombres); la ruta se conserva para enlaces guardados y se
        // redirige a donde el usuario registra y ve los gastos.
        // TPV-I4: el historial y el alta de gastos ya tienen pantallas propias.
        path: 'gastos',
        data: { breadcrumb: 'Gastos' },
        children: [
          { path: '', pathMatch: 'full', loadComponent: () => import('./modules/gastos/pages/gastos-listado/gastos-listado.component').then((m) => m.GastosListadoComponent) },
          { path: 'nuevo', data: { breadcrumb: 'Nuevo' }, loadComponent: () => import('./modules/gastos/gasto-registro.component').then((m) => m.GastoRegistroComponent) },
          { path: 'categorias', data: { breadcrumb: 'Categorías' }, loadComponent: () => import('./modules/gastos/pages/gasto-categorias-listado/gasto-categorias-listado.component').then((m) => m.GastoCategoriasListadoComponent) },
          { path: ':id', data: { breadcrumb: 'Detalle' }, loadComponent: () => import('./modules/gastos/gasto-registro.component').then((m) => m.GastoRegistroComponent) },
        ],
      },
      {
        // Solo lectura -- NotaCreditoController no tiene store()/update()/
        // destroy() (ver el docblock de NotaCreditoService): las notas se
        // generan unicamente desde una Devolucion. Sin rutas 'crear'/'editar'.
        path: 'notas-credito',
        data: { breadcrumb: 'Notas de crédito' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/notas-credito/pages/notas-credito-list/notas-credito-list.component').then(
                (m) => m.NotasCreditoListComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de nota de crédito',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/notas-credito/pages/nota-credito-detalle/nota-credito-detalle.component').then(
                (m) => m.NotaCreditoDetalleComponent,
              ),
          },
        ],
      },
      {
        path: 'gift-cards',
        data: { breadcrumb: 'Gift cards' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/gift-cards/pages/gift-cards-list/gift-cards-list.component').then(
                (m) => m.GiftCardsListComponent,
              ),
          },
          {
            // Ruta estatica ANTES de :id -- mismo motivo que productos/nuevo.
            path: 'nuevo',
            title: 'Nueva gift card',
            data: { breadcrumb: 'Nueva gift card' },
            providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }],
            loadComponent: () =>
              import('./modules/gift-cards/pages/gift-cards-registro/gift-cards-registro.component').then(
                (m) => m.GiftCardsRegistroComponent,
              ),
          },
          {
            // Alias de texto: la emisión vive en /nuevo.
            path: 'emitir',
            redirectTo: 'nuevo',
            pathMatch: 'full',
          },
          {
            path: ':id',
            title: 'Detalle de gift card',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/gift-cards/pages/gift-cards-registro/gift-cards-registro.component').then(
                (m) => m.GiftCardsRegistroComponent,
              ),
          },
        ],
      },
      {
        // Solo lectura + acciones -- CuentaCobrarController no tiene
        // store() (ver el docblock de CuentaCobrarService). Sin ruta 'crear'.
        path: 'cuentas-cobrar',
        data: { breadcrumb: 'Cuentas por cobrar' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/cuentas-cobrar/pages/cuentas-cobrar-list/cuentas-cobrar-list.component').then(
                (m) => m.CuentasCobrarListComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de cuenta por cobrar',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/cuentas-cobrar/pages/cuenta-cobrar-detalle/cuenta-cobrar-detalle.component').then(
                (m) => m.CuentaCobrarDetalleComponent,
              ),
          },
        ],
      },
      {
        // Solo lectura + acciones -- CuentaPagarController no tiene
        // store() (ver el docblock de CuentaPagarService). Sin ruta 'crear'.
        path: 'cuentas-pagar',
        data: { breadcrumb: 'Cuentas por pagar' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/cuentas-pagar/pages/cuentas-pagar-list/cuentas-pagar-list.component').then(
                (m) => m.CuentasPagarListComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de cuenta por pagar',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/cuentas-pagar/pages/cuenta-pagar-detalle/cuenta-pagar-detalle.component').then(
                (m) => m.CuentaPagarDetalleComponent,
              ),
          },
        ],
      },
      {
        path: 'prestamos',
        data: { breadcrumb: 'Préstamos' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/prestamos/pages/prestamos-list/prestamos-list.component').then(
                (m) => m.PrestamosListComponent,
              ),
          },
          {
            path: 'nuevo',
            title: 'Nuevo préstamo',
            data: { breadcrumb: 'Nuevo préstamo' },
            loadComponent: () =>
              import('./modules/prestamos/pages/prestamos-registro/prestamos-registro.component').then(
                (m) => m.PrestamosRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de préstamo',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/prestamos/pages/prestamos-registro/prestamos-registro.component').then(
                (m) => m.PrestamosRegistroComponent,
              ),
          },
        ],
      },
      {
        path: 'payroll',
        data: { breadcrumb: 'Nómina' },
        children: [
          {
            path: 'empleados',
            pathMatch: 'full',
            data: { breadcrumb: 'Empleados' },
            loadComponent: () =>
              import('./modules/payroll/pages/empleados-list/empleados-list.component').then(
                (m) => m.EmpleadosListComponent,
              ),
          },
          {
            path: 'empleados/:id',
            title: 'Detalle de empleado',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/payroll/pages/empleado-detalle/empleado-detalle.component').then(
                (m) => m.EmpleadoDetalleComponent,
              ),
          },
          {
            path: 'nominas',
            pathMatch: 'full',
            data: { breadcrumb: 'Nóminas' },
            loadComponent: () =>
              import('./modules/payroll/pages/nominas-list/nominas-list.component').then(
                (m) => m.NominasListComponent,
              ),
          },
          {
            path: 'nominas/:id',
            title: 'Detalle de nómina',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/payroll/pages/nomina-detalle/nomina-detalle.component').then(
                (m) => m.NominaDetalleComponent,
              ),
          },
        ],
      },
      {
        path: 'pedidos',
        data: { breadcrumb: 'Pedidos' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/delivery/pages/pedidos-list/pedidos-list.component').then(
                (m) => m.PedidosListComponent,
              ),
          },
          {
            path: 'nuevo',
            title: 'Nuevo pedido',
            data: { breadcrumb: 'Nuevo pedido' },
            loadComponent: () =>
              import('./modules/delivery/pages/pedidos-registro/pedidos-registro.component').then(
                (m) => m.PedidosRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de pedido',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/delivery/pages/pedidos-registro/pedidos-registro.component').then(
                (m) => m.PedidosRegistroComponent,
              ),
          },
        ],
      },
      {
        path: 'produccion',
        data: { breadcrumb: 'Producción' },
        children: [
          { path: 'recetas/nueva', redirectTo: 'recetas/nuevo', pathMatch: 'full' },
          { path: 'transformaciones/nueva', redirectTo: 'transformaciones/nuevo', pathMatch: 'full' },
          { path: 'insumos/nuevo', title: 'Nuevo registro', data: { breadcrumb: 'Nuevo' }, loadComponent: () => import('./modules/produccion/pages/insumo-form/insumo-form.component').then(m => m.InsumoFormComponent) },
          {
            path: 'insumos',
            pathMatch: 'full',
            data: { breadcrumb: 'Insumos' },
            loadComponent: () =>
              import('./modules/produccion/pages/insumos-list/insumos-list.component').then(
                (m) => m.InsumosListComponent,
              ),
          },
          {
            path: 'recetas',
            pathMatch: 'full',
            data: { breadcrumb: 'Recetas' },
            loadComponent: () =>
              import('./modules/produccion/pages/recetas-list/recetas-list.component').then(
                (m) => m.RecetasListComponent,
              ),
          },
          {
            path: 'recetas/nuevo',
            providers: [proveedorVariantesActivas, { provide: BUSCADOR_INSUMO, useExisting: InsumoActivoBuscadorService }],
            title: 'Nueva receta',
            data: { breadcrumb: 'Nueva receta' },
            loadComponent: () =>
              import('./modules/produccion/pages/receta-form/receta-form.component').then(
                (m) => m.RecetaFormComponent,
              ),
          },
          { path: 'ordenes/nuevo', title: 'Nuevo registro', data: { breadcrumb: 'Nuevo' }, loadComponent: () => import('./modules/produccion/pages/orden-form/orden-form.component').then(m => m.OrdenFormComponent) },
          {
            path: 'ordenes',
            pathMatch: 'full',
            data: { breadcrumb: 'Órdenes de producción' },
            loadComponent: () =>
              import('./modules/produccion/pages/ordenes-list/ordenes-list.component').then(
                (m) => m.OrdenesListComponent,
              ),
          },
          {
            path: 'transformaciones',
            pathMatch: 'full',
            data: { breadcrumb: 'Transformaciones' },
            loadComponent: () =>
              import('./modules/produccion/pages/transformaciones-list/transformaciones-list.component').then(
                (m) => m.TransformacionesListComponent,
              ),
          },
          {
            path: 'transformaciones/nuevo',
            providers: [proveedorVariantesActivas],
            title: 'Nueva transformación',
            data: { breadcrumb: 'Nueva transformación' },
            loadComponent: () =>
              import('./modules/produccion/pages/transformacion-form/transformacion-form.component').then(
                (m) => m.TransformacionFormComponent,
              ),
          },
        ],
      },
      {
        path: 'ventas-plazos',
        data: { breadcrumb: 'Ventas a plazos' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/ventas-plazos/pages/planes-pago-list/planes-pago-list.component').then(
                (m) => m.PlanesPagoListComponent,
              ),
          },
          {
            // Ruta estatica ANTES de :id -- mismo motivo que productos/nuevo.
            path: 'nuevo',
            title: 'Nuevo plan de pago',
            data: { breadcrumb: 'Nuevo plan de pago' },
            loadComponent: () =>
              import('./modules/ventas-plazos/pages/ventas-plazos-registro/ventas-plazos-registro.component').then(
                (m) => m.VentasPlazosRegistroComponent,
              ),
          },
          {
            path: ':id',
            title: 'Detalle de plan de pago',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/ventas-plazos/pages/ventas-plazos-registro/ventas-plazos-registro.component').then(
                (m) => m.VentasPlazosRegistroComponent,
              ),
          },
        ],
      },
      {
        // Sin lista (ver el docblock de CampanaService) -- solo alta.
        path: 'crm/campanas/nueva',
        data: { breadcrumb: 'Nueva campaña' },
        loadComponent: () =>
          import('./modules/crm/pages/campana-form/campana-form.component').then((m) => m.CampanaFormComponent),
      },
      {
        path: 'cotizaciones',
        data: { breadcrumb: 'Cotizaciones' },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./modules/cotizaciones/pages/cotizaciones-list/cotizaciones-list.component').then(
                (m) => m.CotizacionesListComponent,
              ),
          },
          {
            // Ruta estatica ANTES de :id -- mismo motivo que productos/nuevo.
            path: 'nuevo',
            title: 'Nueva cotización',
            data: { breadcrumb: 'Nueva cotización' },
            providers: [{ provide: BUSCADOR_CLIENTE, useExisting: ClienteActivoBuscadorService }, proveedorVariantesActivas],
            loadComponent: () =>
              import('./modules/cotizaciones/pages/cotizacion-registro/cotizacion-registro.component').then(
                (m) => m.CotizacionRegistroComponent,
              ),
          },
          {
            // Enlaces guardados de la pantalla anterior.
            path: 'crear',
            redirectTo: 'nuevo',
            pathMatch: 'full',
          },
          {
            path: ':id',
            title: 'Cotización',
            data: { breadcrumb: 'Detalle' },
            loadComponent: () =>
              import('./modules/cotizaciones/pages/cotizacion-registro/cotizacion-registro.component').then(
                (m) => m.CotizacionRegistroComponent,
              ),
          },
          {
            path: ':id/editar',
            redirectTo: (url) =>
              new UrlTree(
                new UrlSegmentGroup([new UrlSegment('cotizaciones', {}), new UrlSegment(String(url.params['id']), {})], {}),
                { editar: '1' },
              ),
            pathMatch: 'full',
          },
        ],
      },
      {
        path: 'reportes',
        data: { breadcrumb: 'Reportes' },
        children: [
          {
            path: 'cuentas-cobrar',
            data: { breadcrumb: 'Cuentas por cobrar' },
            loadComponent: () =>
              import('./modules/reportes/pages/reporte-cuentas-cobrar/reporte-cuentas-cobrar.component').then(
                (m) => m.ReporteCuentasCobrarComponent,
              ),
          },
          {
            path: 'cuentas-pagar',
            data: { breadcrumb: 'Cuentas por pagar' },
            loadComponent: () =>
              import('./modules/reportes/pages/reporte-cuentas-pagar/reporte-cuentas-pagar.component').then(
                (m) => m.ReporteCuentasPagarComponent,
              ),
          },
          {
            path: 'crm',
            data: { breadcrumb: 'CRM' },
            loadComponent: () =>
              import('./modules/reportes/pages/reporte-crm/reporte-crm.component').then(
                (m) => m.ReporteCrmComponent,
              ),
          },
          {
            path: 'ventas',
            data: { breadcrumb: 'Ventas' },
            loadComponent: () =>
              import('./modules/reportes/pages/reporte-ventas/reporte-ventas.component').then(
                (m) => m.ReporteVentasComponent,
              ),
          },
        ],
      },
      {
        path: 'unidades-medida',
        data: { breadcrumb: 'Unidades de medida' },
        loadComponent: () =>
          import('./modules/unidades-medida/pages/unidades-medida-list/unidades-medida-list.component').then(
            (m) => m.UnidadesMedidaListComponent,
          ),
      },
      {
        path: 'terminales',
        data: { breadcrumb: 'Terminales' },
        children: [
          {
            path: '',
            data: { breadcrumb: null },
            loadComponent: () => import('./modules/terminales/pages/terminales-listado/terminales-listado.component').then((m) => m.TerminalesListadoComponent),
          },
          {
            path: 'nuevo',
            data: { breadcrumb: 'Nueva terminal' },
            loadComponent: () => import('./modules/terminales/pages/terminal-registro/terminal-registro.component').then((m) => m.TerminalRegistroComponent),
          },
          {
            path: ':id',
            data: { breadcrumb: 'Terminal' },
            loadComponent: () => import('./modules/terminales/pages/terminal-registro/terminal-registro.component').then((m) => m.TerminalRegistroComponent),
          },
        ],
      },
      {
        path: 'sucursales',
        data: { breadcrumb: 'Sucursales' },
        loadComponent: () => import('./modules/administracion/pages/sucursales-listado/sucursales-listado.component').then((m) => m.SucursalesListadoComponent),
      },
      {
        path: 'sucursales/nuevo',
        data: { breadcrumb: 'Nueva sucursal' },
        loadComponent: () => import('./modules/administracion/pages/sucursal-registro/sucursal-registro.component').then((m) => m.SucursalRegistroComponent),
      },
      {
        path: 'sucursales/:id',
        data: { breadcrumb: 'Sucursal' },
        loadComponent: () => import('./modules/administracion/pages/sucursal-registro/sucursal-registro.component').then((m) => m.SucursalRegistroComponent),
      },
      {
        path: 'configuracion/tpv',
        data: { breadcrumb: 'Configuración del TPV' },
        canActivate: [() => inject(SesionActualService).visible('configuracion.ver', undefined, 'tpv')
          || inject(Router).createUrlTree(['/configuracion'])],
        loadComponent: () =>
          import('./modules/configuracion/pages/configuracion-tpv/configuracion-tpv.component').then(
            (m) => m.ConfiguracionTpvComponent,
          ),
      },
      {
        path: 'configuracion',
        data: { breadcrumb: 'Configuración' },
        loadComponent: () =>
          import('./modules/configuracion/pages/configuracion/configuracion.component').then(
            (m) => m.ConfiguracionComponent,
          ),
      },
      {
        path: 'perfil/preferencias',
        data: { breadcrumb: 'Preferencias' },
        loadComponent: () =>
          import('./perfil/pages/preferencias/preferencias.component').then((m) => m.PreferenciasComponent),
      },
      // Solo para desarrollo y e2e; la demo se retira del menú en H10 y la ruta se elimina más adelante.
      {
        path: 'demo/vista-registro',
        title: 'Demo: vista de registro',
        data: { breadcrumb: 'Demo: vista de registro' },
        loadComponent: () => import('./demo/registro-ejemplo.component').then((m) => m.RegistroEjemploComponent),
      },
    ],
  },
];
