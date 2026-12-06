<?php

declare(strict_types=1);

use App\Aplicacion\Inventario\RegistrarCompra;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$datos = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
app(TenantContext::class)->set(Tenant::findOrFail($datos['tenant']));
$usuario = Usuario::findOrFail($datos['usuario']);
$emitir = static function (array $evento): void {
    $archivo = getenv('NIANVA_EVENTOS_COMPRA_LOTE');
    if ($archivo === false || file_put_contents($archivo, json_encode($evento, JSON_THROW_ON_ERROR).PHP_EOL, FILE_APPEND | LOCK_EX) === false) {
        throw new RuntimeException('No se pudo publicar un evento de la compra.');
    }
};
$emitir(['conexion' => (int) DB::selectOne('SELECT CONNECTION_ID() AS id')->id]);
DB::listen(static function (QueryExecuted $evento) use ($emitir): void {
    if (preg_match('/^select\b.*?\bfrom\W+(inventario_stock|inventario_lotes)\b.*?for update/i', $evento->sql, $coincidencias)) {
        $emitir(['bloqueo' => $coincidencias[1], 'transaccion' => $evento->connection->transactionLevel()]);
    }
});

$linea = new LineaCompraDto($datos['variante'], $datos['cantidad'], 10, new DatosLote('C-42'));
app(RegistrarCompra::class)->ejecutar(new CompraDto($datos['proveedor'], null, [$linea]), $usuario);
