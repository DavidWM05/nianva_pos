<?php

declare(strict_types=1);

use App\Aplicacion\Caja\AnularMovimientoEfectivo;
use App\Aplicacion\Caja\RegistrarMovimientoEfectivo;
use App\Aplicacion\Planes\CatalogoTerminales;
use App\Aplicacion\Ventas\RegistrarVenta;
use App\Modules\Inventario\Exceptions\StockInsuficienteException;
use App\Modules\Nucleo\Dtos\GuardarTerminalDto;
use App\Modules\Nucleo\Exceptions\LimitePlanExcedidoException;
use App\Modules\Nucleo\Exceptions\SupervisorRequeridoException;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Dtos\AnularMovimientoEfectivoDto;
use App\Modules\Tpv\Dtos\CrearVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Dtos\PagoDto;
use App\Modules\Tpv\Dtos\RegistrarMovimientoEfectivoDto;
use App\Modules\Tpv\Exceptions\VentaSuspendidaNoDisponibleException;
use App\Modules\Tpv\Models\VentaSuspendida;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;
use Tests\Support\FuenteConcesionTotal;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
config(['planes.entorno' => 'propio']);
$app->bind(FuenteConcesion::class, FuenteConcesionTotal::class);

if (DB::connection()->getDriverName() !== 'mysql') {
    throw new RuntimeException('Las operaciones de concurrencia requieren MySQL real.');
}

$datos = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
$emitir = static function (array $evento): void {
    $archivo = getenv('NIANVA_CONCURRENCIA_EVENTOS');
    if ($archivo === false || file_put_contents($archivo, json_encode($evento, JSON_THROW_ON_ERROR).PHP_EOL, FILE_APPEND | LOCK_EX) === false) {
        throw new RuntimeException('No se pudo publicar el evento del proceso hijo.');
    }
};

// Se observa el SQL ejecutado, sin sustituir ni simular las consultas de producción.
DB::listen(static function (QueryExecuted $evento) use ($emitir): void {
    if (preg_match('/^select\b.*\binventario_stock\b/i', $evento->sql)) {
        $emitir([
            'lectura_stock' => true,
            'for_update' => str_contains(strtolower($evento->sql), 'for update'),
            'transaccion' => $evento->connection->transactionLevel(),
        ]);
    }
});

app(TenantContext::class)->set(Tenant::findOrFail($datos['tenant']));
$usuario = Usuario::findOrFail($datos['usuario']);
$emitir(['conexion' => (int) DB::selectOne('SELECT CONNECTION_ID() AS id')->id]);

if (($argv[1] ?? '') === 'anular_retiro') {
    app(AnularMovimientoEfectivo::class)->ejecutar($datos['movimiento'], new AnularMovimientoEfectivoDto('Anulación concurrente'), $usuario);
    $emitir(['resultado' => 'anular_retiro']);
    exit;
}

if (($argv[1] ?? '') === 'retiro') {
    $movimiento = app(RegistrarMovimientoEfectivo::class)->ejecutar(
        new RegistrarMovimientoEfectivoDto('retiro', '30.00', 'Retiro concurrente'),
        $usuario,
        $datos['terminal'],
    );
    $emitir(['resultado' => 'retiro', 'id' => $movimiento->id]);
    exit;
}

if (($argv[1] ?? '') === 'alta_terminal') {
    config(['planes.entorno' => 'escritorio', 'planes.instalacion' => null, 'planes.concesiones' => []]);
    $app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
    try {
        app(CatalogoTerminales::class)->crear(
            $datos['tenant'],
            new GuardarTerminalDto('Terminal '.$datos['terminal'], $datos['sucursal']),
        );
        $emitir(['resultado' => 'creada']);
    } catch (LimitePlanExcedidoException $excepcion) {
        $emitir(['resultado' => $excepcion->errorCode()]);
    }
    exit;
}

if (($argv[1] ?? '') === 'compra_promedio') {
    require __DIR__.'/operacionCostoPromedio.php';
    exit;
}

if (in_array($argv[1] ?? '', ['cotizacion_convertir', 'cotizacion_crear', 'produccion_completar', 'produccion_insumos', 'transformar', 'insumo_entrada'], true)) {
    require __DIR__.'/operaciones04e.php';
    exit;
}

if (in_array($argv[1] ?? '', ['cxc_abonar', 'l04', 'cxp_pagar', 'gift_cargar', 'gift_recargar', 'nota_aplicar', 'cuota_pagar'], true)) {
    require __DIR__.'/operaciones04d.php';
    exit;
}

if (in_array($argv[1] ?? '', ['apartado_crear', 'apartado_abonar', 'apartado_liquidar', 'apartado_cancelar', 'gasto', 'reembolso'], true)) {
    require __DIR__.'/operaciones04c.php';
    exit;
}

if (($argv[1] ?? '') !== 'venta') {
    require __DIR__.'/operaciones04b.php';
    exit;
}

try {
    $venta = app(RegistrarVenta::class)->ejecutar(new CrearVentaDto(
        clienteId: $datos['cliente'],
        items: [new LineaVentaDto($datos['variante'], 1)],
        pagos: isset($datos['credito']) ? [] : [new PagoDto($datos['metodo'], 100.0)],
        cuponCodigo: null,
        descuentoManual: 0.0,
        giftCardCodigo: null,
        notaCreditoId: null,
        montoCredito: (float) ($datos['credito'] ?? 0),
        ventaSuspendidaUlid: isset($datos['suspendida']) ? (string) VentaSuspendida::query()->findOrFail($datos['suspendida'])->getAttribute('ulid') : null,
    ), $usuario, terminal: Terminal::sinTenant()->findOrFail($datos['terminal']));
    $emitir(['resultado' => 'venta', 'venta_id' => $venta->id]);
} catch (StockInsuficienteException|VentaSuspendidaNoDisponibleException|SupervisorRequeridoException $excepcion) {
    $emitir(['resultado' => $excepcion->errorCode()]);
}
