<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Aplicacion\Precios\GuardarEscalones;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\CargaInicialInventarioDto;
use App\Modules\Inventario\Dtos\FilaImportacionCatalogo;
use App\Modules\Inventario\Dtos\ProductoDto;
use App\Modules\Inventario\Exceptions\ImportacionConErroresException;
use App\Modules\Inventario\Exceptions\ImportacionVencidaException;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\ImportacionCatalogo;
use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Precios\Dtos\GuardarEscalonesDto;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

final class AplicarImportacion
{
    public function __construct(
        private readonly AnalizarImportacionCatalogo $analizar,
        private readonly CargarStockInicial $cargar,
        private readonly RegistrarMovimiento $movimiento,
        private readonly InventarioService $inventario,
        private readonly AsignarAtributosVariante $atributos,
        private readonly GuardarEscalones $mayoreo,
        private readonly CambiarTipoProducto $cambiarTipo,
    ) {}

    public function ejecutar(Usuario $usuario, ImportacionCatalogo $importacion): ImportacionCatalogo
    {
        return DB::transaction(function () use ($usuario, $importacion): ImportacionCatalogo {
            $actual = ImportacionCatalogo::query()->whereKey($importacion->getKey())->lockForUpdate()->firstOrFail();
            abort_unless($actual->sucursal_id === SucursalOperacion::paraEscritura($usuario, null), 404);
            abort_if($actual->actualizar && ! $usuario->tienePermiso('inventario.editar'), 403);
            if ($actual->estado === 'aplicada') {
                return $actual;
            }
            if ($actual->vence_en->isPast() || ! Storage::disk('local')->exists($actual->archivo)) {
                throw new ImportacionVencidaException;
            }
            if ($actual->errores !== []) {
                throw new ImportacionConErroresException;
            }
            $vista = $this->analizar->ejecutar($actual->archivo, $actual->tenant_id, $actual->sucursal_id, $actual->actualizar);
            if ($vista->errores !== []) {
                throw new ImportacionConErroresException;
            }

            $creados = [];
            foreach ($vista->filas as $fila) {
                if ($fila->accion === 'omitir') {
                    continue;
                }
                $this->guardarFila($fila, $actual, $usuario, $creados);
            }
            $actual->update(['estado' => 'aplicada', 'resumen' => $vista->resumen]);

            return $actual;
        });
    }

    /** @param array<string, Producto> $creados */
    private function guardarFila(FilaImportacionCatalogo $fila, ImportacionCatalogo $importacion, Usuario $usuario, array &$creados): void
    {
        $tenant = $importacion->tenant_id;
        $datos = $fila->producto;
        if ($fila->categoria !== null) {
            $datos['categoria_id'] = Categoria::query()->firstOrCreate(['tenant_id' => $tenant, 'nombre' => $fila->categoria])->id;
        }
        if ($fila->departamento !== null) {
            $datos['departamento_id'] = Departamento::query()->firstOrCreate(['tenant_id' => $tenant, 'nombre' => $fila->departamento])->id;
        }
        $nombre = (string) $datos['nombre'];
        $producto = $fila->productoId === null ? ($creados[$nombre] ?? null) : Producto::query()->findOrFail($fila->productoId);
        if ($producto === null) {
            $producto = Producto::query()->create(['tenant_id' => $tenant, ...$datos]);
            $creados[$nombre] = $producto;
        } elseif ($importacion->actualizar && $fila->productoId !== null) {
            // El costo y el precio de la fila solo alteran la variante si el producto ya existe.
            $nuevos = Arr::except($datos, ['precio_compra', 'precio_venta']);
            if ($producto->tipo === $nuevos['tipo']) {
                unset($nuevos['tipo']);
            }
            if ($producto->maneja_lotes === $nuevos['maneja_lotes']) {
                unset($nuevos['maneja_lotes']);
            }
            $producto = $this->cambiarTipo->ejecutar($producto, ProductoDto::desdeDatos($nuevos));
        }

        $datosVariante = $fila->variante;
        if ($fila->varianteId === null) {
            if (! isset($datosVariante['codigo_barras']) && ConfiguracionTenant::actual()?->getAttribute('codigo_barras_automatico')) {
                $datosVariante['codigo_barras'] = $this->codigo($tenant);
            }
            $variante = ProductoVariante::query()->create(['producto_id' => $producto->id, ...$datosVariante]);
        } else {
            $variante = ProductoVariante::query()->lockForUpdate()->findOrFail($fila->varianteId);
            $variante->update($datosVariante);
        }
        if ($fila->atributos !== []) {
            $this->atributos->ejecutar($variante, $fila->atributos);
        }
        if ($fila->escalones !== []) {
            $this->mayoreo->ejecutar($variante, new GuardarEscalonesDto($fila->escalones));
        }
        if ($fila->existencia !== null) {
            $this->cargar->ejecutarSiSinMovimientos(new CargaInicialInventarioDto($variante->id, $importacion->sucursal_id, $fila->existencia, $usuario->id, $fila->lote));
        }
        if ($fila->stockMinimo !== null) {
            $this->inventario->asegurarStock($variante->id, $importacion->sucursal_id, $usuario->id, escribirSaldoInicial: false);
            $stock = $this->movimiento->bloquearStockDe($variante->id, $importacion->sucursal_id, $usuario->id);
            $this->inventario->definirStockMinimo($stock, $fila->stockMinimo);
        }
    }

    private function codigo(int $tenant): string
    {
        do {
            $base = '2'.random_int(10000000000, 99999999999);
            $suma = 0;
            foreach (str_split($base) as $indice => $digito) {
                $suma += (int) $digito * ($indice % 2 === 0 ? 1 : 3);
            }
            $codigo = $base.((10 - $suma % 10) % 10);
        } while (ProductoVariante::query()->where('tenant_id', $tenant)->where('codigo_barras', $codigo)->exists()
            || Presentacion::query()->where('tenant_id', $tenant)->where('codigo_barras', $codigo)->exists());

        return $codigo;
    }
}
