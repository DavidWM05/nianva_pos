<?php

declare(strict_types=1);

namespace App\OpenApi;

use Dedoc\Scramble\Contracts\OperationTransformer;
use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\Generator\Response;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\Types\ObjectType;
use Dedoc\Scramble\Support\RouteInfo;

final class AvisosLotesOpcionales implements OperationTransformer
{
    public function handle(Operation $operation, RouteInfo $routeInfo): void
    {
        $ruta = $routeInfo->route->uri();
        // C4: traspasos_por_recibir también depende del permiso y la feature del usuario.
        $campos = match ($ruta) {
            'api/v1/inicio/resumen' => ['lotes_por_caducar', 'traspasos_por_recibir'],
            'api/v1/configuracion/publica' => ['dias_aviso_caducidad'],
            default => [],
        };
        if ($campos === []) {
            return;
        }

        foreach ($operation->responses ?? [] as $respuesta) {
            if (! $respuesta instanceof Response || $respuesta->code !== 200) {
                continue;
            }
            $esquema = $respuesta->getContent('application/json');
            $tipo = $esquema instanceof Schema ? $esquema->type : null;
            if ($tipo instanceof ObjectType && $ruta === 'api/v1/inicio/resumen') {
                $tipo = $tipo->properties['data'] ?? null;
            }
            if ($tipo instanceof ObjectType) {
                $tipo->setRequired(array_values(array_diff($tipo->required, $campos)));
            }
        }
    }
}
