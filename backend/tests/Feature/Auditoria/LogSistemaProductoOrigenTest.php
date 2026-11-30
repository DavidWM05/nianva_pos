<?php

declare(strict_types=1);

namespace Tests\Feature\Auditoria;

use App\Modules\Auditoria\Models\LogSistema;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class LogSistemaProductoOrigenTest extends TestCase
{
    use RefreshDatabase;

    public function test_producto_origen_es_un_valor_fijo_de_la_plataforma(): void
    {
        config(['app.name' => 'Nianva POS']);

        $log = LogSistema::registrar('info', 'prueba', 'Mensaje de prueba');

        $this->assertSame('nianva-pos', $log->producto_origen);
        $this->assertDatabaseHas('logs_sistema', ['id' => $log->id, 'producto_origen' => 'nianva-pos']);
    }
}
