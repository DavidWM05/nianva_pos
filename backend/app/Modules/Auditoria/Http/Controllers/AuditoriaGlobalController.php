<?php

declare(strict_types=1);

namespace App\Modules\Auditoria\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auditoria\Http\Requests\FiltrarAuditoriaRequest;
use App\Modules\Auditoria\Http\Resources\AuditoriaResource;
use App\Modules\Auditoria\Services\ConsultaAuditoriaGlobal;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;

class AuditoriaGlobalController extends Controller
{
    private const CAMPOS_ORDENABLES = ['created_at'];

    /**
     * Navegador global de auditoria (Fase C, punto 5) -- a diferencia de
     * index() (embebido por registro, sin permiso propio), esta SI exige
     * un permiso dedicado (auditoria.ver): aqui no hay una vista de
     * registro de la que "heredar" la autorizacion, es una pantalla de
     * administracion que ve TODOS los cambios del tenant de una vez.
     */
    #[Group('Auditoria')]
    #[Endpoint(operationId: 'auditoria.global')]
    #[Response(status: 200, description: '', type: 'array{data: array<int, AuditoriaResource>, meta: array{total: int, page: int, rows: int, filtros_aplicados: array<string, mixed>, permisos: array<string, bool>, tablas: array<int, string>, acciones: array<int, string>}}')]
    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('tabla', type: 'string', description: 'Tabla afectada.')]
    #[QueryParameter('usuario_id', type: 'integer', description: 'Usuario que hizo el cambio.')]
    #[QueryParameter('fecha_desde', type: 'string', format: 'date', description: 'Fecha desde.')]
    #[QueryParameter('fecha_hasta', type: 'string', format: 'date', description: 'Fecha hasta.')]
    #[QueryParameter('accion', type: 'string', description: 'Accion: create, update o delete.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function global(FiltrarAuditoriaRequest $request): AnonymousResourceCollection
    {
        $listado = Listado::aplicar(
            $request,
            app(ConsultaAuditoriaGlobal::class)->consulta(),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'created_at',
                'direccion_por_defecto' => 'desc',
                'alcances' => [
                    'tabla' => [
                        'parametro' => 'tabla',
                        'valor' => true,
                        'aplicar' => fn (Builder $consulta) => $consulta->where('tabla_afectada', $request->query('tabla')),
                    ],
                    'usuario_id' => [
                        'parametro' => 'usuario_id',
                        'valor' => true,
                        'aplicar' => fn (Builder $consulta) => $consulta->where('usuario_id', (int) $request->query('usuario_id')),
                    ],
                    'fecha_desde' => [
                        'parametro' => 'fecha_desde',
                        'valor' => true,
                        'aplicar' => fn (Builder $consulta) => $consulta->whereDate('created_at', '>=', $request->query('fecha_desde')),
                    ],
                    'fecha_hasta' => [
                        'parametro' => 'fecha_hasta',
                        'valor' => true,
                        'aplicar' => fn (Builder $consulta) => $consulta->whereDate('created_at', '<=', $request->query('fecha_hasta')),
                    ],
                    'accion' => [
                        'parametro' => 'accion',
                        'valor' => true,
                        'aplicar' => fn (Builder $consulta) => $consulta->where('accion', $request->query('accion')),
                    ],
                ],
            ],
            [],
        );

        /** @var Collection<int, string> $tablas */
        $tablas = app(ConsultaAuditoriaGlobal::class)->tablas();
        /** @var Collection<int, string> $acciones */
        $acciones = app(ConsultaAuditoriaGlobal::class)->acciones();

        return AuditoriaResource::collection($listado['items'])->additional([
            'meta' => [
                'total' => $listado['meta']['total'],
                'page' => $listado['meta']['page'],
                'rows' => $listado['meta']['rows'],
                'filtros_aplicados' => $listado['meta']['filtros_aplicados'],
                'permisos' => $listado['meta']['permisos'],
                'tablas' => $tablas,
                'acciones' => $acciones,
            ],
        ]);
    }
}
