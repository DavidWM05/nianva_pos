<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\AplicarImportacion;
use App\Aplicacion\Inventario\DescargarCatalogo;
use App\Aplicacion\Inventario\PrevisualizarImportacion;
use App\Modules\Inventario\Http\Requests\DescargarCatalogoRequest;
use App\Modules\Inventario\Http\Requests\SubirImportacionCatalogoRequest;
use App\Modules\Inventario\Http\Resources\ImportacionCatalogoResource;
use App\Modules\Inventario\Models\ImportacionCatalogo;
use App\Modules\Nucleo\Models\Usuario;
use Dedoc\Scramble\Attributes\Response as DocumentarRespuesta;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ImportacionCatalogoController
{
    #[DocumentarRespuesta(status: 200, description: 'Plantilla del catálogo', mediaType: 'text/csv', type: 'string', format: 'binary')]
    #[DocumentarRespuesta(status: 200, mediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', type: 'string', format: 'binary')]
    public function plantilla(DescargarCatalogoRequest $request, DescargarCatalogo $descargar): StreamedResponse
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $descargar->ejecutar($usuario, $request->toDto(), plantilla: true);
    }

    #[DocumentarRespuesta(status: 200, description: 'Catálogo y existencias de la sucursal', mediaType: 'text/csv', type: 'string', format: 'binary')]
    #[DocumentarRespuesta(status: 200, mediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', type: 'string', format: 'binary')]
    public function exportacion(DescargarCatalogoRequest $request, DescargarCatalogo $descargar): StreamedResponse
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $descargar->ejecutar($usuario, $request->toDto(), plantilla: false);
    }

    public function store(SubirImportacionCatalogoRequest $request, PrevisualizarImportacion $previsualizar): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return (new ImportacionCatalogoResource($previsualizar->ejecutar($usuario, $request->toDto())))->response()->setStatusCode(201);
    }

    public function aplicar(Request $request, ImportacionCatalogo $importacion, AplicarImportacion $aplicar): ImportacionCatalogoResource
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return new ImportacionCatalogoResource($aplicar->ejecutar($usuario, $importacion));
    }
}
