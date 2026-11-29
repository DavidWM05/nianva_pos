<?php

namespace App\Modules\Nucleo\Http\Controllers;

use App\Aplicacion\Licencia\ActivarLicencia;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Http\Requests\ActivarLicenciaRequest;
use App\Modules\Nucleo\Http\Resources\LicenciaLocalResource;
use App\Modules\Nucleo\Models\LicenciaLocal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Solo lectura, tenant-scoped -- sin permiso especial mas alla de estar
 * autenticado (cualquier usuario del tenant puede ver el estado de su
 * propia licencia; la activacion/revalidacion son operaciones de CLI, no
 * HTTP -- ver licencia:activar/licencia:revalidar).
 *
 * P2: la activacion tambien tiene un POST autenticado para recuperar una
 * instalacion en solo lectura; la revalidacion sigue siendo CLI.
 */
class LicenciaLocalController extends Controller
{
    public function show(Request $request)
    {
        $licenciaLocal = LicenciaLocal::actual();

        if ($licenciaLocal === null || (! $licenciaLocal->tieneCredencial() && $licenciaLocal->getAttribute('prueba_desde') !== null)) {
            abort(404, 'Este tenant no tiene una licencia local registrada.');
        }

        return new LicenciaLocalResource($licenciaLocal);
    }

    public function activar(ActivarLicenciaRequest $request, ActivarLicencia $activar): JsonResponse
    {
        return (new LicenciaLocalResource($activar->ejecutar($request->toDto())))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
