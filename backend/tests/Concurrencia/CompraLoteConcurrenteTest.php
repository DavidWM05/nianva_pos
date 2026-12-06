<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Kardex;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Process\Process;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

#[Group('concurrencia')]
final class CompraLoteConcurrenteTest extends TestCase
{
    use PreparaArq04b;

    public function test_dos_compras_concurrentes_crean_un_solo_lote_y_suman_el_stock(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $datos = $this->negocio04b(stockInicial: 0);
        $datos['producto']->update(['maneja_lotes' => true]);
        $configuracion = config('database.connections.'.DB::getDefaultConnection());
        config(['database.connections.bloqueadorLote' => $configuracion]);
        $bloqueador = DB::connection('bloqueadorLote');
        $procesos = [];
        $canales = [];

        try {
            $bloqueador->beginTransaction();
            $bloqueador->table('inventario_stock')->where('id', $datos['stock']->id)->lockForUpdate()->first();
            foreach ([2, 3] as $cantidad) {
                $canal = tempnam(sys_get_temp_dir(), 'nianva-compra-lote-');
                $this->assertNotFalse($canal);
                $canales[] = $canal;
                $proceso = new Process([PHP_BINARY, base_path('tests/Concurrencia/operacionCompraLote.php')], base_path(), [
                    'NIANVA_EVENTOS_COMPRA_LOTE' => $canal,
                    'APP_ENV' => 'testing', 'APP_KEY' => config('app.key'),
                    'DB_CONNECTION' => 'mysql', 'DB_URL' => '',
                    'DB_HOST' => $configuracion['host'], 'DB_PORT' => (string) $configuracion['port'],
                    'DB_DATABASE' => $configuracion['database'], 'DB_USERNAME' => $configuracion['username'],
                    'DB_PASSWORD' => $configuracion['password'], 'DB_SOCKET' => $configuracion['unix_socket'] ?? '',
                    'CACHE_STORE' => 'array', 'SESSION_DRIVER' => 'array',
                ], json_encode([
                    'tenant' => $datos['tenant']->id, 'usuario' => $datos['usuario']->id,
                    'variante' => $datos['variante']->id, 'proveedor' => $datos['proveedor']->id,
                    'cantidad' => $cantidad,
                ], JSON_THROW_ON_ERROR), 30);
                $procesos[] = $proceso;
                $proceso->start();
            }

            foreach ($procesos as $indice => $proceso) {
                $this->esperarBloqueo($proceso, $canales[$indice]);
            }
            $bloqueador->commit();
            foreach ($procesos as $indice => $proceso) {
                $this->assertSame(0, $proceso->wait(), $proceso->getErrorOutput().$proceso->getOutput());
                $bloqueos = array_values(array_filter($this->eventos($canales[$indice]), static fn (array $evento): bool => isset($evento['bloqueo'])));
                $this->assertSame(['inventario_stock', 'inventario_lotes'], array_column($bloqueos, 'bloqueo'));
                $this->assertGreaterThan(0, min(array_column($bloqueos, 'transaccion')));
            }

            $lote = InventarioLote::query()->where('variante_id', $datos['variante']->id)->sole();
            $this->assertSame('C-42', $lote->getAttribute('codigo'));
            $this->assertSame(5, $lote->getAttribute('cantidad'));
            $this->assertSame(5, $datos['stock']->refresh()->stock_actual);
            $this->assertSame(2, Kardex::query()->where('lote_id', $lote->getKey())->count());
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
            DB::purge('bloqueadorLote');
        }
    }

    private function esperarBloqueo(Process $proceso, string $canal): void
    {
        $limite = microtime(true) + 15;
        do {
            $conexion = $this->eventos($canal)[0]['conexion'] ?? null;
            if ($conexion !== null) {
                $espera = DB::selectOne(
                    'SELECT COUNT(*) AS total FROM performance_schema.data_lock_waits AS espera JOIN performance_schema.threads AS hilo ON hilo.THREAD_ID = espera.REQUESTING_THREAD_ID WHERE hilo.PROCESSLIST_ID = ?',
                    [$conexion],
                );
                if ((int) $espera->total > 0) {
                    return;
                }
            }
            usleep(50000);
        } while ($proceso->isRunning() && microtime(true) < $limite);

        self::fail('La compra no llegó a esperar el stock bloqueado. '.$proceso->getErrorOutput());
    }

    /** @return list<array<string, mixed>> */
    private function eventos(string $canal): array
    {
        $archivo = fopen($canal, 'rb');
        if ($archivo === false) {
            throw new \RuntimeException('No se pudo leer el canal de la compra.');
        }
        try {
            flock($archivo, LOCK_SH);
            $lineas = [];
            while (($linea = fgets($archivo)) !== false) {
                $lineas[] = json_decode($linea, true, 512, JSON_THROW_ON_ERROR);
            }

            return $lineas;
        } finally {
            fclose($archivo);
        }
    }
}
