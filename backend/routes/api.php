<?php

declare(strict_types=1);

use App\Aplicacion\Idempotencia\Idempotencia;
use App\Modules\Apartados\Http\Controllers\ApartadoController;
use App\Modules\Apartados\Http\Controllers\ImpresoAbonoController;
use App\Modules\Auditoria\Http\Controllers\AuditoriaController;
use App\Modules\Auditoria\Http\Controllers\AuditoriaGlobalController;
use App\Modules\Configuracion\Http\Controllers\ConfiguracionController;
use App\Modules\Configuracion\Http\Controllers\ConfiguracionTpvController;
use App\Modules\Configuracion\Http\Controllers\PerfilGiroController;
use App\Modules\Cotizaciones\Http\Controllers\CotizacionController;
use App\Modules\Crm\Http\Controllers\ClienteController;
use App\Modules\CrmAvanzado\Http\Controllers\CrmAvanzadoController;
use App\Modules\CuentasCobrar\Http\Controllers\CuentaCobrarController;
use App\Modules\CuentasPagar\Http\Controllers\CuentaPagarController;
use App\Modules\Devoluciones\Http\Controllers\DevolucionController;
use App\Modules\Gastos\Http\Controllers\GastoCategoriaController;
use App\Modules\Gastos\Http\Controllers\GastoController;
use App\Modules\GiftCards\Http\Controllers\GiftCardController;
use App\Modules\Inventario\Http\Controllers\AtributoController;
use App\Modules\Inventario\Http\Controllers\AtributoValorController;
use App\Modules\Inventario\Http\Controllers\CategoriaController;
use App\Modules\Inventario\Http\Controllers\CompraController;
use App\Modules\Inventario\Http\Controllers\ConteoInventarioController;
use App\Modules\Inventario\Http\Controllers\DepartamentoController;
use App\Modules\Inventario\Http\Controllers\ImagenProductoController;
use App\Modules\Inventario\Http\Controllers\ImportacionCatalogoController;
use App\Modules\Inventario\Http\Controllers\InventarioLoteController;
use App\Modules\Inventario\Http\Controllers\KardexController;
use App\Modules\Inventario\Http\Controllers\MotivoAjusteController;
use App\Modules\Inventario\Http\Controllers\MovimientoInventarioController;
use App\Modules\Inventario\Http\Controllers\PresentacionController;
use App\Modules\Inventario\Http\Controllers\ProductoController;
use App\Modules\Inventario\Http\Controllers\ProductoVarianteController;
use App\Modules\Inventario\Http\Controllers\ProveedorController;
use App\Modules\Inventario\Http\Controllers\ReporteComprasController;
use App\Modules\Inventario\Http\Controllers\ReporteInventarioController;
use App\Modules\Inventario\Http\Controllers\ReporteKardexGeneralController;
use App\Modules\Inventario\Http\Controllers\ReporteReordenController;
use App\Modules\Inventario\Http\Controllers\TraspasoController;
use App\Modules\Metricas\Http\Controllers\ClientesFrecuentesController;
use App\Modules\NotasCredito\Http\Controllers\NotaCreditoController;
use App\Modules\Nucleo\Http\Controllers\AutorizacionSupervisorController;
use App\Modules\Nucleo\Http\Controllers\ConfiguracionSeguridadController;
use App\Modules\Nucleo\Http\Controllers\DispositivosConfiablesController;
use App\Modules\Nucleo\Http\Controllers\InicioController;
use App\Modules\Nucleo\Http\Controllers\LicenciaLocalController;
use App\Modules\Nucleo\Http\Controllers\MetodoPagoController;
use App\Modules\Nucleo\Http\Controllers\PasswordResetController;
use App\Modules\Nucleo\Http\Controllers\PermisoController;
use App\Modules\Nucleo\Http\Controllers\PinSesionController;
use App\Modules\Nucleo\Http\Controllers\RolController;
use App\Modules\Nucleo\Http\Controllers\SesionController;
use App\Modules\Nucleo\Http\Controllers\SucursalAdministracionController;
use App\Modules\Nucleo\Http\Controllers\SucursalController;
use App\Modules\Nucleo\Http\Controllers\TerminalController;
use App\Modules\Nucleo\Http\Controllers\TwoFactorController;
use App\Modules\Nucleo\Http\Controllers\UsuarioController;
use App\Modules\Nucleo\Http\Resources\UsuarioResource;
use App\Modules\Precios\Http\Controllers\CuponController;
use App\Modules\Precios\Http\Controllers\ListaPrecioController;
use App\Modules\Precios\Http\Controllers\PrecioEscalonController;
use App\Modules\Precios\Http\Controllers\ReglaPrecioController;
use App\Modules\Precios\Http\Middleware\SeleccionarListaPrecio;
use App\Modules\Produccion\Http\Controllers\ProduccionController;
use App\Modules\Tpv\Http\Controllers\CajaController;
use App\Modules\Tpv\Http\Controllers\CajasRemotasController;
use App\Modules\Tpv\Http\Controllers\CodigoVentaController;
use App\Modules\Tpv\Http\Controllers\ConsolidadoCajaController;
use App\Modules\Tpv\Http\Controllers\CorteCajaController;
use App\Modules\Tpv\Http\Controllers\ImpresosTpvController;
use App\Modules\Tpv\Http\Controllers\MovimientoEfectivoController;
use App\Modules\Tpv\Http\Controllers\ReporteVentasCajerosController;
use App\Modules\Tpv\Http\Controllers\VentaController;
use App\Modules\Tpv\Http\Controllers\VentaSuspendidaController;
use App\Modules\UnidadesMedida\Http\Controllers\UnidadMedidaController;
use App\Modules\VentasPlazos\Http\Controllers\PlanPagoController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Enlace al portador: el Resource lo emite en una sesión autorizada. Quien tenga la URL puede usarla hasta que caduque o cambie la versión.
Route::get('/productos/{producto}/imagen/{version}', [ImagenProductoController::class, 'show'])
    ->whereNumber('producto')->where('version', '[A-Za-z0-9]{40}')
    ->middleware(['signed', 'throttle:240,1'])->name('productos.imagen.ver');

Route::middleware('auth:sanctum')->group(function () {
    // El frontend llama esto tras login para saber quien es y decidir si
    // debe mostrar la pantalla de configuracion de 2FA -- por eso NO puede
    // estar detras de two-factor.confirmed (ver mas abajo).
    Route::get('/user', fn (Request $request) => new UsuarioResource($request->user()));

    // API-09: usuario, sucursal, permisos, modulos activos y configuracion regional en una
    // sola respuesta. Fuera de two-factor.confirmed por la misma razon que /user.
    Route::get('/sesion', [SesionController::class, 'show']);

    // Escape hatch: si estas rutas estuvieran detras de two-factor.confirmed,
    // un admin sin 2FA configurado nunca podria terminar de configurarlo.
    Route::get('/two-factor/qr-code', [TwoFactorController::class, 'setup']);
    Route::post('/two-factor/confirm', [TwoFactorController::class, 'confirm']);

    // Accion sensible: dos-factor.reciente exige el TOTP de nuevo sin
    // importar si el dispositivo actual es uno ya confiado (ver
    // RequiereDosFactorReciente). Fuera de two-factor.confirmed a proposito,
    // igual que setup/confirm -- debe funcionar aunque el 2FA obligatorio
    // del rol todavia no este configurado.
    Route::post('/password/change', [PasswordResetController::class, 'cambiar'])->middleware('dos-factor.reciente');

    // El PIN, el bloqueo y la selección de terminal siguen disponibles en solo lectura.
    Route::middleware('two-factor.confirmed')->group(function () {
        Route::put('/sesion/pin', [PinSesionController::class, 'guardar']);
        Route::post('/sesion/bloquear', [PinSesionController::class, 'bloquear']);
        Route::post('/sesion/desbloquear', [PinSesionController::class, 'desbloquear'])->name('sesion.desbloquear');
        Route::get('/sesion/terminales', [SesionController::class, 'terminales'])->middleware('permiso:caja.ver');
        Route::put('/sesion/terminal', [SesionController::class, 'elegirTerminal']);

        // P2: recuperacion desde la pantalla. Debe quedar fuera de licencia.operativa;
        // en solo lectura la tienda no podria salir de ese estado.
        Route::post('/licencia-local/activar', [LicenciaLocalController::class, 'activar'])
            ->middleware(['permiso:licencia.activar', 'throttle:licencia-activar']);
    });

    // Rutas de modulos reales (Inventario, TPV, etc.): las escrituras requieren licencia operativa.
    Route::middleware(['two-factor.confirmed', 'licencia.operativa'])->group(function () {
        Route::get('/supervisores', [AutorizacionSupervisorController::class, 'disponibles'])->middleware('permiso:caja.ver');
        Route::post('/autorizaciones', [AutorizacionSupervisorController::class, 'store'])->middleware('permiso:caja.ver');

        Route::middleware('permiso:terminales.administrar')->group(function () {
            Route::get('/terminales', [TerminalController::class, 'index']);
            Route::post('/terminales', [TerminalController::class, 'store']);
            Route::get('/terminales/{terminal}', [TerminalController::class, 'show'])->whereNumber('terminal');
            Route::put('/terminales/{terminal}', [TerminalController::class, 'update'])->whereNumber('terminal');
            Route::delete('/terminales/{terminal}', [TerminalController::class, 'destroy'])->whereNumber('terminal');
            Route::get('/terminales/{terminal}/configuracion-tpv', [ConfiguracionTpvController::class, 'showTerminal'])->whereNumber('terminal');
            Route::put('/terminales/{terminal}/configuracion-tpv', [ConfiguracionTpvController::class, 'updateTerminal'])->whereNumber('terminal');
            Route::delete('/terminales/{terminal}/configuracion-tpv', [ConfiguracionTpvController::class, 'destroyTerminal'])->whereNumber('terminal');
            Route::post('/terminales/{terminal}/configuracion-tpv/copiar', [ConfiguracionTpvController::class, 'copiarTerminal'])->whereNumber('terminal');
        });

        Route::get('/configuracion-seguridad', [ConfiguracionSeguridadController::class, 'show'])
            ->middleware('permiso:configuracion.ver');
        Route::put('/configuracion-seguridad', [ConfiguracionSeguridadController::class, 'update'])
            ->middleware('permiso:configuracion.editar');

        Route::get('/dispositivos-confiables', [DispositivosConfiablesController::class, 'index']);
        Route::delete('/dispositivos-confiables/{dispositivo}', [DispositivosConfiablesController::class, 'destroy']);
        Route::delete('/dispositivos-confiables', [DispositivosConfiablesController::class, 'destroyTodos']);

        // Cliente de licenciamiento: solo lectura, sin permiso especial --
        // cualquier usuario autenticado del tenant puede ver el estado de
        // su propia licencia. Activar/revalidar son CLI, no HTTP.
        Route::get('/licencia-local', [LicenciaLocalController::class, 'show']);

        // Inicio (Fase C, punto 4): resumen de ventas del dia + apartados
        // por vencer. reportes.ver, sembrado sin usarse hasta ahora.
        Route::get('/inicio/resumen', [InicioController::class, 'resumen'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        // UI19-I4: serie de ventas por periodo para la gráfica del Inicio (UI-22).
        Route::get('/inicio/serie', [InicioController::class, 'serie'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');

        // Administracion (Fase C): Usuarios/Roles/Permisos.
        Route::get('/usuarios', [UsuarioController::class, 'index'])->middleware('permiso:usuarios.ver')->middleware('feature:administracion');
        Route::post('/usuarios', [UsuarioController::class, 'store'])->middleware('permiso:usuarios.crear')->middleware('feature:administracion');
        Route::get('/usuarios/{usuario}', [UsuarioController::class, 'show'])->middleware('permiso:usuarios.ver')->middleware('feature:administracion');
        Route::put('/usuarios/{usuario}', [UsuarioController::class, 'update'])->middleware('permiso:usuarios.editar')->middleware('feature:administracion');
        Route::patch('/usuarios/{usuario}/desactivar', [UsuarioController::class, 'desactivar'])
            ->middleware('permiso:usuarios.eliminar')->middleware('feature:administracion');
        // Reemplaza el autoservicio que existia en TwoFactorController::disable()
        // (eliminado) -- desactivar el 2FA de OTRO usuario ya no es
        // autoservicio, solo administracion. dos-factor.reciente aqui exige
        // el TOTP de quien ejecuta la accion (el admin), no del usuario
        // objetivo -- ver UsuarioController::desactivarDosFactor().
        Route::post('/usuarios/{usuario}/desactivar-2fa', [UsuarioController::class, 'desactivarDosFactor'])
            ->middleware(['permiso:usuarios.editar', 'dos-factor.reciente'])->middleware('feature:administracion');

        Route::get('/roles', [RolController::class, 'index'])->middleware('permiso:roles.ver')->middleware('feature:administracion,central');
        Route::post('/roles', [RolController::class, 'store'])->middleware('permiso:roles.crear')->middleware('feature:administracion,central');
        Route::get('/roles/{rol}', [RolController::class, 'show'])->middleware('permiso:roles.ver')->middleware('feature:administracion,central');
        Route::put('/roles/{rol}', [RolController::class, 'update'])->middleware('permiso:roles.editar')->middleware('feature:administracion,central');
        Route::delete('/roles/{rol}', [RolController::class, 'destroy'])->middleware('permiso:roles.eliminar')->middleware('feature:administracion,central');

        // Catalogo de permisos (para el checklist del formulario de Rol) --
        // mismo permiso que ver roles, no uno propio de "administrar permisos"
        // (ver PermisoController).
        Route::get('/permisos', [PermisoController::class, 'index'])->middleware('permiso:roles.ver');

        // Selector de sucursal del formulario de Usuario -- catalogo de
        // apoyo simple, mismo criterio que CategoriaController antes de su
        // CRUD (ver el reporte): sin CRUD propio, fuera de alcance de esta
        // fase, solo el listado que necesita el formulario.
        Route::get('/sucursales', [SucursalController::class, 'index'])->middleware('permiso:usuarios.ver');

        // SUC: administracion de sucursales. GET /sucursales conserva su contrato anterior.
        Route::get('/administracion/sucursales', [SucursalAdministracionController::class, 'adminIndex'])->middleware(['permiso:sucursales.ver', 'feature:multisucursal']);
        Route::get('/sucursales/{sucursal}', [SucursalAdministracionController::class, 'show'])->whereNumber('sucursal')->middleware('permiso:sucursales.ver');
        Route::post('/sucursales', [SucursalAdministracionController::class, 'store'])->middleware(['permiso:sucursales.crear', 'feature:multisucursal']);
        Route::put('/sucursales/{sucursal}', [SucursalAdministracionController::class, 'update'])->whereNumber('sucursal')->middleware('permiso:sucursales.editar');
        Route::patch('/sucursales/{sucursal}/estado', [SucursalAdministracionController::class, 'estado'])->whereNumber('sucursal')->middleware('permiso:sucursales.eliminar');

        // CRM: primer modulo de negocio real conectado al shell.
        Route::get('/clientes', [ClienteController::class, 'index'])->middleware('permiso:clientes.ver')->middleware('feature:clientes');
        Route::post('/clientes', [ClienteController::class, 'store'])->middleware('permiso:clientes.crear')->middleware('feature:clientes');
        Route::get('/clientes/frecuentes', [ClientesFrecuentesController::class, 'reporte'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/clientes/frecuentes/exportar', [ClientesFrecuentesController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');

        Route::get('/clientes/{cliente}', [ClienteController::class, 'show'])->middleware('permiso:clientes.ver')->middleware('feature:clientes');
        Route::put('/clientes/{cliente}', [ClienteController::class, 'update'])->middleware('permiso:clientes.editar')->middleware('feature:clientes');
        Route::patch('/clientes/{cliente}/desactivar', [ClienteController::class, 'desactivar'])
            ->middleware('permiso:clientes.eliminar')->middleware('feature:clientes');
        // Vive en el controlador de Tpv (no Crm) para no invertir la
        // dependencia Tpv->Crm ya establecida -- ver VentaController.
        Route::get('/clientes/{cliente}/ventas', [VentaController::class, 'porCliente'])
            ->middleware('permiso:clientes.ver')->middleware('feature:clientes');

        // Mismo permiso dedicado que el navegador global (ver AuditoriaController).
        Route::get('/auditoria', [AuditoriaController::class, 'index'])->middleware('permiso:auditoria.ver')->middleware('feature:administracion');
        // Navegador global (Fase C, punto 5) -- SI exige permiso dedicado
        // (ver AuditoriaController::global()). Ruta estatica ANTES de que
        // exista cualquier /auditoria/{id} (no existe hoy, pero mantiene
        // la convencion del resto de rutas nuevas).
        Route::get('/auditoria/global', [AuditoriaGlobalController::class, 'global'])->middleware('permiso:auditoria.ver')->middleware('feature:administracion');

        // Inventario: segundo modulo de negocio real. Categorias/departamentos
        // comparten el namespace de permisos inventario.* (ver CategoriaController).
        Route::get('/categorias', [CategoriaController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::get('/categorias/{categoria}', [CategoriaController::class, 'show'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::post('/categorias', [CategoriaController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::put('/categorias/{categoria}', [CategoriaController::class, 'update'])
            ->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::patch('/categorias/{categoria}/desactivar', [CategoriaController::class, 'desactivar'])
            ->middleware('permiso:inventario.eliminar')->middleware('feature:catalogo');

        // ARQ-07: atributos genericos de variante y sus valores (sub-recurso).
        Route::get('/atributos', [AtributoController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::get('/atributos/{atributo}', [AtributoController::class, 'show'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::post('/atributos', [AtributoController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::put('/atributos/{atributo}', [AtributoController::class, 'update'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::delete('/atributos/{atributo}', [AtributoController::class, 'destroy'])->middleware('permiso:inventario.eliminar')->middleware('feature:catalogo');
        Route::post('/atributos/{atributo}/valores', [AtributoValorController::class, 'store'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::put('/atributo-valores/{valor}', [AtributoValorController::class, 'update'])->middleware('permiso:inventario.editar');
        Route::delete('/atributo-valores/{valor}', [AtributoValorController::class, 'destroy'])->middleware('permiso:inventario.editar');

        Route::get('/departamentos', [DepartamentoController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::get('/departamentos/{departamento}', [DepartamentoController::class, 'show'])
            ->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::post('/departamentos', [DepartamentoController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::put('/departamentos/{departamento}', [DepartamentoController::class, 'update'])
            ->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::patch('/departamentos/{departamento}/desactivar', [DepartamentoController::class, 'desactivar'])
            ->middleware('permiso:inventario.eliminar')->middleware('feature:catalogo');

        Route::get('/compras/reporte', [ReporteComprasController::class, 'reporte'])->middleware('permiso:reportes.ver')->middleware('feature:compras_proveedores');
        Route::get('/compras/reporte/exportar', [ReporteComprasController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:compras_proveedores,reportes_csv');

        Route::get('/inventario/kardex', [ReporteKardexGeneralController::class, 'reporte'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/inventario/kardex/exportar', [ReporteKardexGeneralController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');

        Route::get('/inventario/reorden', [ReporteReordenController::class, 'reorden'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/inventario/reorden/exportar', [ReporteReordenController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
        Route::put('/inventario/stock-minimo', [ReporteReordenController::class, 'asignar'])->middleware(['permiso:inventario.editar'])->middleware(Idempotencia::class)->middleware('feature:catalogo');

        Route::get('/inventario/valorizado', [ReporteInventarioController::class, 'valorizado'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/inventario/valorizado/exportar', [ReporteInventarioController::class, 'valorizadoExportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
        Route::get('/inventario/sin-movimiento', [ReporteInventarioController::class, 'sinMovimiento'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/inventario/sin-movimiento/exportar', [ReporteInventarioController::class, 'sinMovimientoExportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');

        Route::get('/productos', [ProductoController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::post('/productos', [ProductoController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::post('/productos/rapido', [ProductoController::class, 'rapido'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo')->middleware(Idempotencia::class);
        Route::get('/productos/plantilla', [ImportacionCatalogoController::class, 'plantilla'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::post('/productos/importacion', [ImportacionCatalogoController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::post('/productos/importacion/{importacion}/aplicar', [ImportacionCatalogoController::class, 'aplicar'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo')->middleware(Idempotencia::class);
        Route::get('/productos/exportacion', [ImportacionCatalogoController::class, 'exportacion'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::get('/productos/{producto}', [ProductoController::class, 'show'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::put('/productos/{producto}', [ProductoController::class, 'update'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::post('/productos/{producto}/imagen', [ImagenProductoController::class, 'store'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::delete('/productos/{producto}/imagen', [ImagenProductoController::class, 'destroy'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::patch('/productos/{producto}/desactivar', [ProductoController::class, 'desactivar'])
            ->middleware('permiso:inventario.eliminar')->middleware('feature:catalogo');

        Route::get('/producto-variantes/{variante}/escalones', [PrecioEscalonController::class, 'listar'])
            ->middleware(['permiso:reglas_precio.ver', 'feature:cupones_promociones_mayoreo']);
        Route::put('/producto-variantes/{variante}/escalones', [PrecioEscalonController::class, 'guardar'])
            ->middleware(['permiso:reglas_precio.editar', 'feature:cupones_promociones_mayoreo']);
        Route::get('/producto-variantes/{variante}/presentaciones', [PresentacionController::class, 'listar'])->middleware('permiso:inventario.ver')->middleware('feature:inventario');
        Route::post('/producto-variantes/{variante}/presentaciones', [PresentacionController::class, 'store'])->middleware('permiso:inventario.editar')->middleware('feature:inventario');
        Route::put('/producto-variantes/{variante}/presentaciones/{presentacion}', [PresentacionController::class, 'update'])->middleware('permiso:inventario.editar')->middleware('feature:inventario');
        Route::delete('/producto-variantes/{variante}/presentaciones/{presentacion}', [PresentacionController::class, 'destroy'])->middleware('permiso:inventario.editar')->middleware('feature:inventario');

        Route::post('/productos/{producto}/variantes', [ProductoVarianteController::class, 'store'])
            ->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::put('/producto-variantes/{variante}', [ProductoVarianteController::class, 'update'])
            ->middleware('permiso:inventario.editar')->middleware('feature:inventario');
        Route::patch('/producto-variantes/{variante}/desactivar', [ProductoVarianteController::class, 'desactivar'])
            ->middleware('permiso:inventario.eliminar')->middleware('feature:inventario');

        Route::prefix('inventario/conteos')->middleware('feature:inventario')->group(function (): void {
            Route::get('/', [ConteoInventarioController::class, 'index'])->middleware('permiso:inventario.ver');
            Route::post('/', [ConteoInventarioController::class, 'store'])->middleware('permiso:inventario.contar');
            Route::get('/{conteo}', [ConteoInventarioController::class, 'show'])->middleware('permiso:inventario.ver');
            Route::get('/{conteo}/revision', [ConteoInventarioController::class, 'revision'])->middleware('permiso:inventario.ver');
            Route::put('/{conteo}/lineas', [ConteoInventarioController::class, 'capturar'])->middleware('permiso:inventario.contar');
            Route::post('/{conteo}/no-contados-a-cero', [ConteoInventarioController::class, 'noContadosACero'])->middleware('permiso:inventario.contar');
            Route::post('/{conteo}/aplicar', [ConteoInventarioController::class, 'aplicar'])
                ->middleware('permiso:inventario.aplicar_conteo')->middleware(Idempotencia::class);
            Route::post('/{conteo}/cancelar', [ConteoInventarioController::class, 'cancelar'])
                ->middleware('permiso:inventario.aplicar_conteo')->middleware(Idempotencia::class);
        });

        Route::prefix('inventario/traspasos')->middleware('feature:multisucursal')->group(function (): void {
            Route::get('/', [TraspasoController::class, 'index'])->middleware('permiso:inventario.ver');
            // C4: antes de /{traspaso}, que tomaría "sucursales" como un ULID.
            Route::get('/sucursales', [TraspasoController::class, 'sucursales'])->middleware('permiso:inventario.ver');
            Route::get('/{traspaso}', [TraspasoController::class, 'show'])->middleware('permiso:inventario.ver');
            Route::get('/{traspaso}/impreso', [TraspasoController::class, 'impreso'])->middleware('permiso:inventario.ver');
            Route::post('/', [TraspasoController::class, 'store'])
                ->middleware('permiso:inventario.traspasar')->middleware(Idempotencia::class);
            Route::post('/{traspaso}/recibir', [TraspasoController::class, 'recibir'])
                ->middleware('permiso:inventario.recibir_traspaso')->middleware(Idempotencia::class);
            Route::post('/{traspaso}/cancelar', [TraspasoController::class, 'cancelar'])
                ->middleware('permiso:inventario.traspasar')->middleware(Idempotencia::class);
        });

        Route::get('/inventario/lotes', [InventarioLoteController::class, 'index'])
            ->middleware('permiso:inventario.ver')->middleware('feature:inventario');

        // D28: catálogo de motivos del movimiento manual. Se consulta con inventario.ver; crear,
        // editar y desactivar piden inventario.editar, el mismo permiso que registra el movimiento.
        Route::prefix('inventario/motivos-ajuste')->middleware('feature:inventario')->group(function (): void {
            Route::get('/', [MotivoAjusteController::class, 'index'])->middleware('permiso:inventario.ver');
            Route::get('/{motivoAjuste}', [MotivoAjusteController::class, 'show'])->middleware('permiso:inventario.ver');
            Route::post('/', [MotivoAjusteController::class, 'store'])->middleware('permiso:inventario.editar');
            Route::put('/{motivoAjuste}', [MotivoAjusteController::class, 'update'])->middleware('permiso:inventario.editar');
            Route::patch('/{motivoAjuste}/desactivar', [MotivoAjusteController::class, 'desactivar'])->middleware('permiso:inventario.editar');
        });

        Route::post('/inventario/movimientos', [MovimientoInventarioController::class, 'store'])
            ->middleware('permiso:inventario.editar')->middleware(Idempotencia::class)->middleware('feature:inventario');

        Route::get('/producto-variantes/{variante}/kardex', [KardexController::class, 'porVariante'])
            ->middleware('permiso:inventario.ver')->middleware('feature:inventario');

        // Proveedores: catalogo de apoyo (necesario para registrar compras,
        // ver mas abajo) -- mismo permiso que el resto de catalogos de
        // Inventario, no uno dedicado.
        Route::get('/proveedores', [ProveedorController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:compras_proveedores');
        Route::post('/proveedores', [ProveedorController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:compras_proveedores');
        Route::patch('/proveedores/{proveedor}/desactivar', [ProveedorController::class, 'desactivar'])
            ->middleware('permiso:inventario.eliminar')->middleware('feature:compras_proveedores');

        // Unica puerta HTTP hacia InventarioService::registrarCompra() --
        // antes no existia (ver el reporte del bug "no puedo ingresar
        // stock"). compras.ver/crear ya estaban en el catalogo de permisos
        // sembrado, sin usarse hasta ahora.
        Route::post('/compras', [CompraController::class, 'store'])->middleware('permiso:compras.crear')->middleware(Idempotencia::class)->middleware('feature:compras_proveedores');

        // Precios y Promociones: tercer modulo real.
        Route::get('/precios/listas', [ListaPrecioController::class, 'index'])->middleware('permiso:listas_precio.ver');
        Route::get('/precios/listas/disponibles', [ListaPrecioController::class, 'disponibles'])->middleware('permiso:precios.elegir_lista');
        Route::post('/precios/listas', [ListaPrecioController::class, 'store'])->middleware('permiso:listas_precio.crear');
        Route::get('/precios/listas/{lista}', [ListaPrecioController::class, 'show'])->middleware('permiso:listas_precio.ver');
        Route::put('/precios/listas/{lista}', [ListaPrecioController::class, 'update'])->middleware('permiso:listas_precio.editar');
        Route::patch('/precios/listas/{lista}/desactivar', [ListaPrecioController::class, 'desactivar'])->middleware('permiso:listas_precio.eliminar');
        Route::post('/precios/listas/{lista}/items', [ListaPrecioController::class, 'guardarItem'])->middleware('permiso:listas_precio.editar');
        Route::put('/precios/listas/{lista}/items/{item}', [ListaPrecioController::class, 'actualizarItem'])->middleware('permiso:listas_precio.editar');
        Route::delete('/precios/listas/{lista}/items/{item}', [ListaPrecioController::class, 'quitarItem'])->middleware('permiso:listas_precio.editar');
        Route::post('/precios/listas/{lista}/clientes', [ListaPrecioController::class, 'asignarCliente'])->middleware('permiso:listas_precio.editar');
        Route::delete('/precios/listas/{lista}/clientes/{asignacion}', [ListaPrecioController::class, 'quitarCliente'])->middleware('permiso:listas_precio.editar');

        Route::get('/reglas-precio', [ReglaPrecioController::class, 'index'])->middleware('permiso:reglas_precio.ver')->middleware('feature:cupones_promociones_mayoreo');
        Route::get('/reglas-precio/{regla}', [ReglaPrecioController::class, 'show'])->middleware('permiso:reglas_precio.ver')->middleware('feature:cupones_promociones_mayoreo');
        Route::post('/reglas-precio', [ReglaPrecioController::class, 'store'])->middleware('permiso:reglas_precio.crear')->middleware('feature:cupones_promociones_mayoreo');
        Route::put('/reglas-precio/{regla}', [ReglaPrecioController::class, 'update'])
            ->middleware('permiso:reglas_precio.editar')->middleware('feature:cupones_promociones_mayoreo');
        Route::patch('/reglas-precio/{regla}/desactivar', [ReglaPrecioController::class, 'desactivar'])
            ->middleware('permiso:reglas_precio.eliminar')->middleware('feature:cupones_promociones_mayoreo');

        Route::get('/cupones', [CuponController::class, 'index'])->middleware('permiso:cupones.ver')->middleware('feature:cupones_promociones_mayoreo');
        Route::get('/cupones/{cupon}', [CuponController::class, 'show'])->middleware('permiso:cupones.ver')->middleware('feature:cupones_promociones_mayoreo');
        Route::post('/cupones', [CuponController::class, 'store'])->middleware('permiso:cupones.crear')->middleware('feature:cupones_promociones_mayoreo');
        Route::put('/cupones/{cupon}', [CuponController::class, 'update'])->middleware('permiso:cupones.editar')->middleware('feature:cupones_promociones_mayoreo');
        Route::patch('/cupones/{cupon}/desactivar', [CuponController::class, 'desactivar'])
            ->middleware('permiso:cupones.eliminar')->middleware('feature:cupones_promociones_mayoreo');
        // Parte del flujo de venta (TPV), no de la administracion del
        // catalogo de cupones -- ver el comentario en CuponController::validar().
        Route::post('/cupones/validar', [CuponController::class, 'validar'])->middleware('permiso:ventas.crear')->middleware('feature:cupones_promociones_mayoreo');

        // TPV: cuarto modulo real, el que junta Crm+Inventario+Precios en
        // un flujo de captura (ver VentaController/CajaController).
        // Metodos de pago vive en Nucleo (no Tpv) -- ver MetodoPagoController.
        Route::get('/metodos-pago', [MetodoPagoController::class, 'index'])->middleware('permiso:metodos_pago.ver');
        Route::get('/metodos-pago/{metodoPago}', [MetodoPagoController::class, 'show'])
            ->middleware('permiso:metodos_pago.ver');
        Route::post('/metodos-pago', [MetodoPagoController::class, 'store'])->middleware('permiso:metodos_pago.crear');
        // D27: antes de /metodos-pago/{metodoPago} para que "orden" no se lea como un id.
        Route::put('/metodos-pago/orden', [MetodoPagoController::class, 'ordenar'])->middleware('permiso:metodos_pago.editar');
        Route::put('/metodos-pago/{metodoPago}', [MetodoPagoController::class, 'update'])
            ->middleware('permiso:metodos_pago.editar');
        Route::patch('/metodos-pago/{metodoPago}/desactivar', [MetodoPagoController::class, 'desactivar'])
            ->middleware('permiso:metodos_pago.eliminar');

        Route::get('/caja/{cajaSesion}/impreso', [ImpresosTpvController::class, 'corte'])->middleware('permiso:caja.ver')->middleware('feature:caja');
        Route::get('/caja/movimientos-efectivo', [MovimientoEfectivoController::class, 'porCaja'])
            ->middleware(['permiso:caja.ver', 'feature:caja']);
        Route::get('/caja/movimientos-efectivo/{movimiento}', [MovimientoEfectivoController::class, 'show'])
            ->middleware(['permiso:caja.ver', 'feature:caja']);
        Route::post('/caja/movimientos-efectivo', [MovimientoEfectivoController::class, 'store'])
            ->middleware(['permiso:caja.ver', 'feature:caja', Idempotencia::class]);
        Route::post('/caja/movimientos-efectivo/{movimiento}/anular', [MovimientoEfectivoController::class, 'anular'])
            ->middleware(['permiso:caja.anular_movimiento', 'feature:caja', Idempotencia::class]);
        Route::get('/caja/cortes', [CorteCajaController::class, 'index'])->middleware('permiso:caja.ver')->middleware('feature:caja');
        Route::get('/caja/cortes/csv', [CorteCajaController::class, 'csv'])->middleware('permiso:caja.ver')->middleware('feature:caja');
        Route::get('/caja/cortes/{corte}', [CorteCajaController::class, 'show'])->middleware('permiso:caja.ver')->middleware('feature:caja');
        Route::post('/caja/cortes/{corte}/conciliar', [CorteCajaController::class, 'conciliar'])->middleware('permiso:caja.conciliar')->middleware(Idempotencia::class)->middleware('feature:caja');
        Route::post('/caja/cortes/{corte}/revisar', [CorteCajaController::class, 'revisar'])->middleware('permiso:caja.conciliar')->middleware(Idempotencia::class)->middleware('feature:caja');
        Route::get('/caja/actual', [CajaController::class, 'actual'])->middleware('permiso:caja.ver')->middleware('feature:caja');
        Route::get('/caja/remotas', CajasRemotasController::class)->middleware('permiso:caja.cerrar_remota')->middleware('feature:multicaja');
        Route::get('/caja/consolidado', [ConsolidadoCajaController::class, 'show'])->middleware('permiso:caja.cerrar_remota')->middleware('feature:multicaja');
        Route::post('/caja/consolidado', [ConsolidadoCajaController::class, 'store'])->middleware('permiso:caja.cerrar_remota')->middleware(Idempotencia::class)->middleware('feature:multicaja');
        Route::post('/caja/abrir', [CajaController::class, 'abrir'])->middleware('permiso:caja.abrir')->middleware(Idempotencia::class)->middleware('feature:caja');
        Route::patch('/caja/{cajaSesion}/cerrar', [CajaController::class, 'cerrar'])->middleware('permiso:caja.cerrar')->middleware(Idempotencia::class)->middleware('feature:caja');

        Route::get('/ventas', [VentaController::class, 'index'])->middleware('permiso:ventas.ver')->middleware('feature:tpv');
        Route::post('/ventas', [VentaController::class, 'store'])->middleware(['permiso:ventas.crear', SeleccionarListaPrecio::class])->middleware(Idempotencia::class)->middleware('feature:tpv');
        Route::get('/ventas/codigo', CodigoVentaController::class)->middleware('permiso:ventas.crear')->middleware('feature:tpv');
        Route::post('/ventas/cotizar', [VentaController::class, 'cotizar'])->middleware(['permiso:ventas.crear', SeleccionarListaPrecio::class])->middleware('feature:tpv');
        Route::get('/ventas/reporte-cajeros', [ReporteVentasCajerosController::class, 'reporte'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/ventas/reporte-cajeros/exportar', [ReporteVentasCajerosController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
        Route::get('/ventas/reporte', [VentaController::class, 'reporte'])->middleware('permiso:reportes.ver')->middleware('feature:reportes');
        Route::get('/ventas/reporte/exportar', [VentaController::class, 'exportar'])->middleware(['permiso:reportes.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
        Route::get('/ventas/{venta}/impreso', [ImpresosTpvController::class, 'venta'])->middleware('permiso:ventas.ver')->middleware('feature:tpv');
        Route::middleware('feature:tpv')->prefix('ventas/suspendidas')->group(function (): void {
            Route::post('/', [VentaSuspendidaController::class, 'store'])->middleware('permiso:ventas.suspender');
            Route::get('/', [VentaSuspendidaController::class, 'index'])->middleware('permiso:ventas.crear');
            Route::get('/{suspendida}', [VentaSuspendidaController::class, 'show'])->whereUlid('suspendida')->middleware('permiso:ventas.crear');
            Route::delete('/{suspendida}', [VentaSuspendidaController::class, 'destroy'])->whereUlid('suspendida')->middleware('permiso:ventas.crear');
        });

        Route::get('/ventas/{venta}', [VentaController::class, 'show'])->middleware('permiso:ventas.ver')->middleware('feature:tpv');
        Route::patch('/ventas/{venta}/anular', [VentaController::class, 'anular'])->middleware('permiso:ventas.anular')->middleware(Idempotencia::class)->middleware('feature:tpv');

        // Apartados: quinto modulo real, reutiliza el mismo carrito/cotizacion
        // de TPV (ver ApartadoService, que depende de VentaService/InventarioService).
        // "liquidar" queda detras de apartados.abonar (no hay un permiso
        // apartados.liquidar dedicado en el catalogo sembrado -- liquidar es,
        // en esencia, cobrar el saldo final, el mismo gesto que abonar) para
        // que un vendedor pueda cerrar un apartado sin ser admin.
        Route::get('/apartados', [ApartadoController::class, 'index'])->middleware('permiso:apartados.ver')->middleware('feature:apartados');
        Route::post('/apartados', [ApartadoController::class, 'store'])->middleware(['permiso:apartados.crear', SeleccionarListaPrecio::class])->middleware(Idempotencia::class)->middleware('feature:apartados');
        Route::get('/apartados/{apartado}/abonos/{abono}/impreso', ImpresoAbonoController::class)->scopeBindings()->middleware('permiso:apartados.ver')->middleware('feature:apartados');
        Route::get('/apartados/{apartado}', [ApartadoController::class, 'show'])->middleware('permiso:apartados.ver')->middleware('feature:apartados');
        Route::post('/apartados/{apartado}/abonos', [ApartadoController::class, 'registrarAbono'])
            ->middleware('permiso:apartados.abonar')->middleware(Idempotencia::class)->middleware('feature:apartados');
        Route::patch('/apartados/{apartado}/liquidar', [ApartadoController::class, 'liquidar'])
            ->middleware('permiso:apartados.abonar')->middleware(Idempotencia::class)->middleware('feature:apartados');
        Route::patch('/apartados/{apartado}/cancelar', [ApartadoController::class, 'cancelar'])
            ->middleware('permiso:apartados.cancelar')->middleware(Idempotencia::class)->middleware('feature:apartados');

        // Devoluciones: sexto modulo real. Reutiliza VentaService (venta
        // sombra de un cambio) e InventarioService (ver DevolucionService) --
        // sin permiso propio de "cambio" vs "devolucion", el catalogo
        // sembrado solo tiene devoluciones.ver/crear para ambos casos.
        Route::get('/devoluciones', [DevolucionController::class, 'index'])->middleware('permiso:devoluciones.ver')->middleware('feature:devoluciones');
        Route::post('/devoluciones', [DevolucionController::class, 'store'])->middleware('permiso:devoluciones.crear')->middleware(Idempotencia::class)->middleware('feature:devoluciones');
        Route::get('/devoluciones/{devolucion}', [DevolucionController::class, 'show'])
            ->middleware('permiso:devoluciones.ver')->middleware('feature:devoluciones');

        // Gastos: septimo modulo real. Sin pantalla propia -- vive dentro
        // de la vista de caja de TPV (ver el reporte). index() siempre
        // exige caja_sesion_id (no pagina un historial general).
        Route::get('/gastos/categorias', [GastoCategoriaController::class, 'index'])->middleware('permiso:gastos.ver')->middleware('feature:caja');
        Route::get('/gastos/categorias/opciones', [GastoCategoriaController::class, 'opciones'])->middleware('permiso:gastos.crear')->middleware('feature:caja');
        Route::get('/gastos/categorias/{categoria}', [GastoCategoriaController::class, 'show'])->middleware('permiso:gastos.ver')->middleware('feature:caja');
        Route::post('/gastos/categorias', [GastoCategoriaController::class, 'store'])->middleware('permiso:configuracion.editar')->middleware('feature:caja');
        Route::put('/gastos/categorias/{categoria}', [GastoCategoriaController::class, 'update'])->middleware('permiso:configuracion.editar')->middleware('feature:caja');
        Route::delete('/gastos/categorias/{categoria}', [GastoCategoriaController::class, 'destroy'])->middleware('permiso:configuracion.editar')->middleware('feature:caja');
        Route::get('/gastos/csv', [GastoController::class, 'csv'])->middleware('permiso:gastos.ver')->middleware('feature:caja');
        Route::get('/gastos/{gasto}', [GastoController::class, 'show'])->middleware('permiso:gastos.ver')->middleware('feature:caja');
        Route::post('/gastos/{gasto}/anular', [GastoController::class, 'anular'])->middleware('permiso:gastos.anular')->middleware(Idempotencia::class)->middleware('feature:caja');
        Route::get('/gastos', [GastoController::class, 'index'])->middleware('permiso:gastos.ver')->middleware('feature:caja');
        Route::post('/gastos', [GastoController::class, 'store'])->middleware('permiso:gastos.crear')->middleware(Idempotencia::class)->middleware('feature:caja');

        // Configuracion (moneda, ticket, logo, backup): octavo modulo real.
        // Un solo permiso (configuracion.editar) gatea tanto ver como
        // editar -- a diferencia de configuracion-seguridad (ver/editar
        // separados), aqui no tiene sentido "ver pero no poder tocar"
        // estos ajustes.
        Route::get('/configuracion', [ConfiguracionController::class, 'show'])->middleware('permiso:configuracion.editar');
        Route::put('/configuracion', [ConfiguracionController::class, 'update'])->middleware('permiso:configuracion.editar');
        Route::get('/configuracion/tpv', [ConfiguracionTpvController::class, 'show'])->middleware('permiso:configuracion.ver');
        Route::put('/configuracion/tpv', [ConfiguracionTpvController::class, 'update'])->middleware('permiso:configuracion.editar');
        // ARQ-07: perfiles de giro (datos) y aplicar uno al tenant.
        Route::get('/perfiles-giro', [PerfilGiroController::class, 'catalogo'])->middleware('permiso:configuracion.editar');
        Route::put('/configuracion/perfil-giro', [PerfilGiroController::class, 'update'])->middleware('permiso:configuracion.editar');
        // Sin permiso dedicado a proposito -- ver el docblock de publica().
        Route::get('/configuracion/publica', [ConfiguracionController::class, 'publica']);

        // Unidades de Medida: catalogo de Inventario.
        Route::get('/unidades-medida', [UnidadMedidaController::class, 'index'])->middleware('permiso:inventario.ver')->middleware('feature:catalogo');
        Route::post('/unidades-medida', [UnidadMedidaController::class, 'store'])->middleware('permiso:inventario.crear')->middleware('feature:catalogo');
        Route::put('/unidades-medida/{id}', [UnidadMedidaController::class, 'update'])->middleware('permiso:inventario.editar')->middleware('feature:catalogo');
        Route::delete('/unidades-medida/{id}', [UnidadMedidaController::class, 'destroy'])->middleware('permiso:inventario.eliminar')->middleware('feature:catalogo');

        // Cotizaciones / Presupuestos
        Route::middleware('modulo:cotizaciones')->group(function () {
            Route::get('/cotizaciones', [CotizacionController::class, 'index'])->middleware('permiso:cotizaciones.ver');
            Route::post('/cotizaciones', [CotizacionController::class, 'store'])->middleware(['permiso:cotizaciones.crear', SeleccionarListaPrecio::class]);
            Route::get('/cotizaciones/{cotizacion}', [CotizacionController::class, 'show'])->middleware('permiso:cotizaciones.ver');
            Route::put('/cotizaciones/{cotizacion}', [CotizacionController::class, 'update'])->middleware(['permiso:cotizaciones.editar', SeleccionarListaPrecio::class]);
            Route::delete('/cotizaciones/{cotizacion}', [CotizacionController::class, 'destroy'])->middleware('permiso:cotizaciones.eliminar');
            Route::post('/cotizaciones/{cotizacion}/convertir', [CotizacionController::class, 'convertir'])->middleware('permiso:cotizaciones.convertir')->middleware(Idempotencia::class);
        });

        // Cuentas por Cobrar (CxC)
        Route::middleware('modulo:cxc')->group(function () {
            Route::get('/cuentas-cobrar', [CuentaCobrarController::class, 'index'])->middleware('permiso:cuentas_cobrar.ver');
            Route::get('/cuentas-cobrar/reporte', [CuentaCobrarController::class, 'reporte'])->middleware('permiso:reportes_cuentas_cobrar.ver');
            Route::get('/cuentas-cobrar/reporte/exportar', [CuentaCobrarController::class, 'exportar'])->middleware(['permiso:reportes_cuentas_cobrar.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
            Route::get('/cuentas-cobrar/clientes/{cliente}/credito', [CuentaCobrarController::class, 'creditoCliente'])->middleware('permiso:ventas.credito');
            Route::get('/cuentas-cobrar/{cuentaCobrar}', [CuentaCobrarController::class, 'show'])->middleware('permiso:cuentas_cobrar.ver');
            Route::post('/cuentas-cobrar/{cuentaCobrar}/abonos', [CuentaCobrarController::class, 'registrarAbono'])->middleware('permiso:cuentas_cobrar.registrar_abono')->middleware(Idempotencia::class);
            Route::post('/cuentas-cobrar/{cuentaCobrar}/anular', [CuentaCobrarController::class, 'anular'])->middleware('permiso:cuentas_cobrar.anular')->middleware(Idempotencia::class);
        });

        // Cuentas por Pagar (CxP)
        Route::middleware('modulo:cxp')->group(function () {
            Route::get('/cuentas-pagar', [CuentaPagarController::class, 'index'])->middleware('permiso:cuentas_pagar.ver');
            Route::get('/cuentas-pagar/reporte', [CuentaPagarController::class, 'reporte'])->middleware('permiso:reportes_cuentas_pagar.ver');
            Route::get('/cuentas-pagar/reporte/exportar', [CuentaPagarController::class, 'exportar'])->middleware(['permiso:reportes_cuentas_pagar.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
            Route::get('/cuentas-pagar/{cuentaPagar}', [CuentaPagarController::class, 'show'])->middleware('permiso:cuentas_pagar.ver');
            Route::post('/cuentas-pagar/{cuentaPagar}/pagos', [CuentaPagarController::class, 'registrarPago'])->middleware('permiso:cuentas_pagar.registrar_pago')->middleware(Idempotencia::class);
            Route::post('/cuentas-pagar/{cuentaPagar}/anular', [CuentaPagarController::class, 'anular'])->middleware('permiso:cuentas_pagar.anular')->middleware(Idempotencia::class);
        });

        // CRM Avanzado (extension del modulo CRM existente)
        Route::middleware('modulo:crm_avanzado')->group(function () {
            Route::get('/clientes/{cliente}/loyalty', [CrmAvanzadoController::class, 'loyalty'])->middleware('permiso:loyalty.ver');
            Route::post('/clientes/{cliente}/loyalty/ajustar', [CrmAvanzadoController::class, 'ajustarPuntos'])->middleware('permiso:loyalty.ajustar');
            Route::get('/crm/reporte', [CrmAvanzadoController::class, 'reporte'])->middleware('permiso:reportes_crm.ver');
            Route::get('/crm/reporte/exportar', [CrmAvanzadoController::class, 'exportar'])->middleware(['permiso:reportes_crm.ver', 'permiso:reportes.exportar'])->middleware('feature:reportes,reportes_csv');
        });

        // Gift Cards
        Route::middleware('modulo:gift_cards')->group(function () {
            Route::get('/gift-cards', [GiftCardController::class, 'index'])->middleware('permiso:gift_cards.ver');
            Route::post('/gift-cards', [GiftCardController::class, 'store'])->middleware('permiso:gift_cards.emitir')->middleware(Idempotencia::class);
            Route::get('/gift-cards/saldo', [GiftCardController::class, 'saldo'])
                ->middleware(['permiso:gift_cards.consultar_saldo', 'throttle:gift-card-saldo']);
            Route::get('/gift-cards/{giftCard}', [GiftCardController::class, 'show'])->middleware('permiso:gift_cards.ver');
            Route::post('/gift-cards/{giftCard}/recargar', [GiftCardController::class, 'recargar'])->middleware('permiso:gift_cards.recargar')->middleware(Idempotencia::class);
            Route::post('/gift-cards/{giftCard}/cancelar', [GiftCardController::class, 'cancelar'])->middleware('permiso:gift_cards.cancelar')->middleware(Idempotencia::class);
        });

        // Notas de Credito
        Route::middleware('modulo:notas_credito')->group(function () {
            Route::get('/notas-credito', [NotaCreditoController::class, 'index'])->middleware('permiso:notas_credito.ver');
            Route::get('/notas-credito/{notaCredito}', [NotaCreditoController::class, 'show'])->middleware('permiso:notas_credito.ver');
            Route::get('/clientes/{cliente}/notas-credito', [NotaCreditoController::class, 'activasPorCliente'])->middleware('permiso:notas_credito.ver');
        });

        // Produccion / Recetas
        Route::middleware('modulo:produccion')->group(function () {
            Route::get('/insumos', [ProduccionController::class, 'insumosIndex'])->middleware('permiso:produccion.ver');
            Route::post('/insumos', [ProduccionController::class, 'insumosStore'])->middleware('permiso:produccion.crear');
            Route::get('/insumos/{insumo}/stocks', [ProduccionController::class, 'insumoStocks'])->middleware('permiso:produccion.ver');
            Route::post('/insumos/{insumo}/stocks', [ProduccionController::class, 'insumoStocksStore'])->middleware('permiso:produccion.crear');
            Route::get('/recetas', [ProduccionController::class, 'recetasIndex'])->middleware('permiso:produccion.ver');
            Route::post('/recetas', [ProduccionController::class, 'recetasStore'])->middleware('permiso:produccion.crear');
            Route::get('/ordenes-produccion', [ProduccionController::class, 'ordenesIndex'])->middleware('permiso:produccion.ver');
            Route::post('/ordenes-produccion', [ProduccionController::class, 'ordenesStore'])->middleware('permiso:produccion.crear');
            Route::patch('/ordenes-produccion/{ordenProduccion}/estado', [ProduccionController::class, 'ordenesCambiarEstado'])->middleware('permiso:produccion.completar');
            Route::get('/transformaciones', [ProduccionController::class, 'transformacionesIndex'])->middleware('permiso:produccion.ver');
            Route::post('/transformaciones', [ProduccionController::class, 'transformacionStore'])->middleware('permiso:produccion.transformar');
        });

        // Ventas a Plazos (extension; depende de Tpv y Crm, no al reves)
        Route::middleware('modulo:ventas_plazos')->group(function () {
            Route::get('/planes-pago-cliente', [PlanPagoController::class, 'index'])->middleware('permiso:ventas_plazos.ver');
            Route::get('/planes-pago-cliente/{plan}', [PlanPagoController::class, 'show'])->middleware('permiso:ventas_plazos.ver');
            Route::post('/ventas/{venta}/plan-pago', [PlanPagoController::class, 'crearPlan'])->middleware('permiso:ventas_plazos.crear')->middleware(Idempotencia::class)->middleware('feature:tpv');
            Route::post('/planes-pago-cliente/{plan}/pagar-cuota', [PlanPagoController::class, 'pagarCuota'])->middleware('permiso:ventas_plazos.crear')->middleware(Idempotencia::class);
        });

    });
});
