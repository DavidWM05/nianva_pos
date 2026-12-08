<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Process\Process;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

#[Group('concurrencia')]
final class TraspasoConcurrenteTest extends TestCase
{
    use PreparaArq04b;

    public function test_dos_envios_desde_el_mismo_stock_no_lo_dejan_negativo(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $datos = $this->negocio04b(stockInicial: 5);
        $config = config('database.connections.'.DB::getDefaultConnection());
        config(['database.connections.bloqueadorTraspaso' => $config]);
        $bloqueador = DB::connection('bloqueadorTraspaso');
        $destinos = Sucursal::factory()->count(2)->for($datos['tenant'])->create();
        $procesos = [];
        $canales = [];

        try {
            $bloqueador->beginTransaction();
            $bloqueador->table('inventario_stock')->where('id', $datos['stock']->id)->lockForUpdate()->first();
            foreach ($destinos as $destino) {
                $canal = tempnam(sys_get_temp_dir(), 'nianva-traspaso-');
                $this->assertNotFalse($canal);
                $canales[] = $canal;
                $proceso = new Process([PHP_BINARY, base_path('tests/Concurrencia/operacionTraspaso.php')], base_path(), [
                    'APP_ENV' => 'testing', 'APP_KEY' => config('app.key'),
                    'DB_CONNECTION' => 'mysql', 'DB_URL' => '',
                    'DB_HOST' => $config['host'], 'DB_PORT' => (string) $config['port'],
                    'DB_DATABASE' => $config['database'], 'DB_USERNAME' => $config['username'],
                    'DB_PASSWORD' => $config['password'], 'DB_SOCKET' => $config['unix_socket'] ?? '',
                    'CACHE_STORE' => 'array', 'SESSION_DRIVER' => 'array',
                ], json_encode([
                    'tenant' => $datos['tenant']->id, 'usuario' => $datos['usuario']->id,
                    'origen' => $datos['sucursal']->id, 'destino' => $destino->id,
                    'variante' => $datos['variante']->id, 'canal' => $canal,
                ], JSON_THROW_ON_ERROR), 30);
                $proceso->start();
                $procesos[] = $proceso;
            }
            foreach ($procesos as $indice => $proceso) {
                $this->esperarBloqueo($proceso, $canales[$indice]);
            }
            $bloqueador->commit();

            $resultados = [];
            foreach ($procesos as $proceso) {
                $this->assertSame(0, $proceso->wait(), $proceso->getErrorOutput());
                $resultados[] = trim($proceso->getOutput());
            }
            sort($resultados);
            $this->assertSame(['enviado', 'stock_insuficiente'], $resultados);
            $this->assertSame(1, $datos['stock']->refresh()->stock_actual);
            $this->assertSame(1, Traspaso::query()->where('tenant_id', $datos['tenant']->id)->count());
            $salida = Kardex::query()->where('variante_id', $datos['variante']->id)->where('motivo', 'traspaso')->sole();
            $this->assertSame(1, $salida->stock_despues);
        } finally {
            foreach ($procesos as $proceso) {
                if ($proceso->isRunning()) {
                    $proceso->stop();
                }
            }
            if ($bloqueador->transactionLevel() > 0) {
                $bloqueador->rollBack();
            }
            foreach ($canales as $canal) {
                unlink($canal);
            }
            DB::purge('bloqueadorTraspaso');
            app(TenantContext::class)->set(null);
        }
    }

    private function esperarBloqueo(Process $proceso, string $canal): void
    {
        $limite = microtime(true) + 15;
        do {
            $archivo = fopen($canal, 'rb');
            $this->assertNotFalse($archivo);
            try {
                flock($archivo, LOCK_SH);
                $id = (int) stream_get_contents($archivo);
            } finally {
                fclose($archivo);
            }

            if ($id > 0) {
                $espera = DB::selectOne(
                    'SELECT COUNT(*) AS total FROM performance_schema.data_lock_waits AS espera JOIN performance_schema.threads AS hilo ON hilo.THREAD_ID = espera.REQUESTING_THREAD_ID WHERE hilo.PROCESSLIST_ID = ?',
                    [$id],
                );
                if ((int) $espera->total > 0) {
                    return;
                }
            }
            usleep(50000);
        } while ($proceso->isRunning() && microtime(true) < $limite);

        self::fail('El traspaso no llegó a esperar el stock bloqueado. '.$proceso->getErrorOutput());
    }
}
