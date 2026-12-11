<?php

namespace Tests\Feature\Dtos;

use App\Modules\Delivery\Dtos\CrearPedidoDto;
use App\Modules\Delivery\Http\Requests\CrearPedidoRequest;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Sucursal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

class EntradasTipadasCongeladosDtoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private Sucursal $sucursalExtra;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio([]);
        $this->sucursalExtra = Sucursal::create([
            'tenant_id' => $this->tenant->id,
            'nombre' => 'Norte A',
        ]);
    }

    public function test_pedido_dto_sin_todas_usa_la_sucursal_del_usuario(): void
    {
        $request = $this->validar(CrearPedidoRequest::class, [
            'cliente_id' => $this->cliente->ulid,
        ]);

        $dto = $request->toDto();

        $this->assertInstanceOf(CrearPedidoDto::class, $dto);
        $this->assertSame($this->sucursal->id, $dto->sucursalId);
    }

    public function test_pedido_dto_con_todas_usa_la_sucursal_solicitada(): void
    {
        $this->darPermisosA($this->usuario, ['sucursales.todas']);

        $request = $this->validar(CrearPedidoRequest::class, [
            'cliente_id' => $this->cliente->ulid,
            'sucursal_id' => $this->sucursalExtra->id,
        ]);

        $dto = $request->toDto();

        $this->assertInstanceOf(CrearPedidoDto::class, $dto);
        $this->assertSame($this->sucursalExtra->id, $dto->sucursalId);
    }

    /**
     * @param  class-string<SolicitudNegocio>  $clase
     * @param  array<string, mixed>  $payload
     */
    private function validar(string $clase, array $payload): SolicitudNegocio
    {
        $request = $clase::create('/api/v1/test', 'POST', $payload);
        $request->setContainer(app());
        $request->setRedirector(app('redirect'));
        $request->setUserResolver(fn () => $this->usuario);
        $request->validateResolved();

        return $request;
    }
}
