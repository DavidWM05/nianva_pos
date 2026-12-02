<?php

namespace App\Modules\Auditoria\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auditoria\Http\Requests\ListarAuditoriaRegistroRequest;
use App\Modules\Auditoria\Models\Auditoria;
use Illuminate\Http\JsonResponse;

/**
 * Consumido por AuditLogViewerComponent (ui-shared) via AuditoriaService
 * del frontend -- ver ese componente para el contrato exacto de forma.
 * index() y global() exigen `permiso:auditoria.ver`: ver el historial es
 * una capacidad propia, no algo que se herede de haber podido abrir el
 * registro. El aislamiento real lo da BelongsToTenant en Auditoria.
 * Correccion (UI19-H6c3): global() vive en AuditoriaGlobalController.
 */
class AuditoriaController extends Controller
{
    public function index(ListarAuditoriaRegistroRequest $request): JsonResponse
    {
        $dto = $request->toDto();

        $entradas = Auditoria::where('tabla_afectada', $dto->tabla)
            ->where('registro_id', $dto->registroId)
            ->with('usuario:id,nombre,apellido')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(/** @return array<string, mixed> */ fn (Auditoria $entrada) => [
                'id' => $entrada->id,
                'tabla_afectada' => $entrada->tabla_afectada,
                'registro_id' => $entrada->registro_id,
                /** @var 'create'|'update'|'delete' */
                'accion' => $entrada->accion,
                'usuario_id' => $entrada->usuario_id,
                'usuario_nombre' => $entrada->usuario?->nombre,
                /** @var array<string, array{antes: mixed, despues: mixed}>|null */
                'cambios' => $entrada->cambios,
                'fecha' => $entrada->created_at,
            ]);

        return response()->json(['data' => $entradas]);
    }
}
