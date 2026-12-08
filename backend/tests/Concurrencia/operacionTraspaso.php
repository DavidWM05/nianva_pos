<?php

declare(strict_types=1);

use App\Aplicacion\Inventario\EnviarTraspaso;
use App\Modules\Inventario\Dtos\LineasTraspaso;
use App\Modules\Inventario\Dtos\NuevoTraspaso;
use App\Modules\Inventario\Exceptions\StockInsuficienteException;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$datos = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
app(TenantContext::class)->set(Tenant::query()->findOrFail($datos['tenant']));
$canal = fopen($datos['canal'], 'wb');
if ($canal === false) {
    throw new RuntimeException('No se pudo abrir el canal de concurrencia del traspaso.');
}
flock($canal, LOCK_EX);
fwrite($canal, (string) DB::selectOne('SELECT CONNECTION_ID() AS id')->id);
flock($canal, LOCK_UN);
fclose($canal);

try {
    app(EnviarTraspaso::class)->ejecutar(new NuevoTraspaso(
        $datos['tenant'], $datos['usuario'], $datos['origen'], $datos['destino'],
        new LineasTraspaso([$datos['variante'] => 4]),
    ));
    echo 'enviado';
} catch (StockInsuficienteException $error) {
    echo $error->errorCode();
}
