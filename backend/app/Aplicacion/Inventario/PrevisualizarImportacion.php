<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\SubirImportacionCatalogoDto;
use App\Modules\Inventario\Models\ImportacionCatalogo;
use App\Modules\Inventario\SoporteImportacion\FormatosCatalogo;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

final class PrevisualizarImportacion
{
    public function __construct(private readonly AnalizarImportacionCatalogo $analizar) {}

    public function ejecutar(Usuario $usuario, SubirImportacionCatalogoDto $dto): ImportacionCatalogo
    {
        abort_if($dto->actualizar && ! $usuario->tienePermiso('inventario.editar'), 403);
        $sucursal = SucursalOperacion::paraEscritura($usuario, null);
        $tenant = (int) $usuario->getAttribute('tenant_id');
        $archivo = $dto->archivo->storeAs(
            'importaciones-catalogo/'.$tenant,
            Str::ulid().'.'.FormatosCatalogo::porExtension($dto->archivo->getClientOriginalExtension()),
            'local',
        );
        if ($archivo === false) {
            throw new RuntimeException('No se pudo guardar el archivo para importación.');
        }

        try {
            $vista = $this->analizar->ejecutar($archivo, $tenant, $sucursal, $dto->actualizar);

            return ImportacionCatalogo::query()->create([
                'tenant_id' => $tenant,
                'sucursal_id' => $sucursal,
                'estado' => 'vista_previa',
                'actualizar' => $dto->actualizar,
                'archivo' => $archivo,
                'resumen' => $vista->resumen,
                'errores' => $vista->errores,
                'vence_en' => now()->addDay(),
            ]);
        } catch (Throwable $error) {
            Storage::disk('local')->delete($archivo);
            throw $error;
        }
    }
}
