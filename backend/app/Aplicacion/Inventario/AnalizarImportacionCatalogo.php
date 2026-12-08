<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\FilaImportacionCatalogo;
use App\Modules\Inventario\Dtos\VistaImportacionCatalogo;
use App\Modules\Inventario\Exceptions\ImportacionExcedeLimiteException;
use App\Modules\Inventario\Models\AtributoValor;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\SoporteImportacion\FormatosCatalogo;
use App\Modules\Inventario\Support\CamposProducto;
use App\Modules\Inventario\Support\CamposProductoVariante;
use App\Modules\Inventario\Support\UnidadDeVariante;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Precios\Exceptions\EscalonesInvalidosException;
use App\Modules\Precios\Models\PrecioEscalon;
use App\Modules\Precios\Support\NormalizarEscalones;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

final class AnalizarImportacionCatalogo
{
    // Aplicar 5,000 filas tardó 34 s y PHP suele cortar a los 30; la cola queda para la Fase 8.
    private const LIMITE = 2000;

    public function ejecutar(string $archivo, int $tenant, int $sucursal, bool $actualizar): VistaImportacionCatalogo
    {
        $filas = [];
        $errores = [];
        $resumen = ['crear' => 0, 'actualizar' => 0, 'omitir' => 0, 'variantes' => ['crear' => 0, 'actualizar' => 0, 'omitir' => 0], 'categorias' => [], 'departamentos' => [], 'avisos' => []];
        $atributos = ColumnasCatalogo::atributos($tenant);
        $unidades = UnidadMedida::query()->where('activo', true)->get()->keyBy('nombre');
        $categorias = Categoria::query()->where('tenant_id', $tenant)->get()->keyBy('nombre');
        $departamentos = Departamento::query()->where('tenant_id', $tenant)->get()->keyBy('nombre');
        $valores = AtributoValor::query()->whereIn('atributo_id', array_values($atributos))->get()->groupBy('atributo_id');
        $productos = Producto::query()->where('tenant_id', $tenant)
            ->with(['variantes.valoresAtributo', 'categoria', 'departamento'])->get()->keyBy('nombre');
        $productosPorId = $productos->keyBy('id');
        $codigos = [];
        foreach ($productos as $existente) {
            foreach ($existente->variantes as $conCodigo) {
                if ($conCodigo instanceof ProductoVariante && $conCodigo->codigo_barras !== null) {
                    $codigos[$conCodigo->codigo_barras] = $conCodigo;
                }
            }
        }
        $extension = pathinfo($archivo, PATHINFO_EXTENSION);
        $lector = FormatosCatalogo::abrir($extension);
        $cabecera = null;
        $vistos = [];
        $plusVistos = [];
        $datosComunes = [];
        $productosPorAccion = [];
        $numero = 0;
        foreach ($lector->leer(Storage::disk('local')->path($archivo)) as $celdas) {
            $numero++;
            if ($numero > self::LIMITE + 1) {
                throw new ImportacionExcedeLimiteException(self::LIMITE);
            }
            if ($cabecera === null) {
                $cabecera = array_map(static fn ($texto): string => trim((string) $texto), $celdas);
                if (! in_array('nombre', $cabecera, true) || count($cabecera) !== count(array_unique($cabecera))) {
                    return new VistaImportacionCatalogo([], $resumen, [['fila' => 1, 'columna' => 'nombre', 'mensaje' => 'Usa la plantilla del catálogo con encabezados únicos.']]);
                }

                continue;
            }
            $campos = array_combine($cabecera, array_pad(array_slice($celdas, 0, count($cabecera)), count($cabecera), null));
            $campos = array_map(static fn ($texto): ?string => trim((string) $texto) === '' ? null : trim((string) $texto), $campos);
            if (array_filter($campos, static fn ($dato): bool => $dato !== null) === []) {
                continue;
            }

            $validacion = [];
            $idsAtributos = [];
            foreach ($atributos as $columna => $atributo) {
                if (! isset($campos[$columna])) {
                    continue;
                }
                $valor = $valores->get($atributo)?->firstWhere('valor', $campos[$columna]);
                if ($valor === null) {
                    $validacion[$columna] = 'El valor no existe en el atributo.';
                } else {
                    $idsAtributos[] = $valor->id;
                }
            }
            sort($idsAtributos);
            $codigo = $campos['codigo_barras'] ?? null;
            $nombre = $campos['nombre'] ?? '';
            $porCodigo = $codigo === null ? null : ($codigos[$codigo] ?? null);
            $producto = $porCodigo === null ? $productos->get($nombre) : $productosPorId->get($porCodigo->getAttribute('producto_id'));
            $variante = $porCodigo;
            if ($variante === null && $codigo === null && $producto !== null) {
                $encontrada = $producto->variantes->first(function ($candidata) use ($idsAtributos): bool {
                    return $candidata instanceof ProductoVariante
                        && $candidata->valoresAtributo->pluck('atributo_valor_id')->sort()->values()->all() === $idsAtributos;
                });
                $variante = $encontrada instanceof ProductoVariante ? $encontrada : null;
            }
            $clave = $variante === null ? ($codigo === null ? $nombre.'|'.implode(',', $idsAtributos) : 'codigo:'.$codigo) : 'variante:'.$variante->id;
            if (isset($vistos[$clave])) {
                $validacion['codigo_barras'] = 'La variante está repetida en el archivo.';
            }
            $vistos[$clave] = true;
            // D21: el índice único no ve dos filas nuevas con el mismo PLU; se avisa aquí.
            if (isset($campos['plu'])) {
                if (isset($plusVistos[$campos['plu']])) {
                    $validacion['plu'] = 'El PLU está repetido en el archivo.';
                }
                $plusVistos[$campos['plu']] = true;
            }

            if ($producto !== null && ! $producto->getAttribute('activo')) {
                $validacion['nombre'] = 'El producto está inactivo.';
            }
            if ($variante !== null && ! $variante->getAttribute('activo')) {
                $validacion['codigo_barras'] = 'La variante está inactiva.';
            }

            $tipo = $campos['tipo'] ?? $producto->tipo ?? 'inventariable';
            $manejaLotes = $campos['maneja_lotes'] ?? ($producto?->maneja_lotes ? '1' : '0');
            $unidad = isset($campos['unidad']) ? $unidades->get($campos['unidad']) : null;
            if (isset($campos['unidad']) && $unidad === null) {
                $validacion['unidad'] = 'La unidad de medida debe existir y estar activa.';
            }
            // D5: con movimientos en el kardex, la unidad de la variante ya no cambia.
            if ($unidad !== null && $variante !== null
                && (int) $variante->getAttribute('unidad_medida_id') !== (int) $unidad->getKey()
                && UnidadDeVariante::tieneMovimientos((int) $variante->getKey())) {
                $validacion['unidad'] = 'La variante ya tiene movimientos de inventario; su unidad de medida no se puede cambiar.';
            }
            foreach (['categoria' => $categorias, 'departamento' => $departamentos] as $columna => $catalogo) {
                if (isset($campos[$columna]) && $catalogo->get($campos[$columna])?->getAttribute('activo') === false) {
                    $validacion[$columna] = 'El registro del catálogo está inactivo.';
                }
            }
            $datosProducto = array_filter([
                'nombre' => $nombre,
                'tipo' => $tipo,
                'precio_compra' => $campos['costo'] ?? null,
                'precio_venta' => $campos['precio_venta'] ?? null,
                'tasa_iva' => $campos['iva'] ?? null,
                'exento_iva' => $campos['exento_iva'] ?? null,
                'maneja_lotes' => $manejaLotes,
            ], static fn ($dato): bool => $dato !== null);
            $datosVariante = array_filter([
                'codigo_barras' => $codigo,
                'plu' => $campos['plu'] ?? null,
                'costo' => $campos['costo'] ?? null,
                'precio_venta' => $campos['precio_venta'] ?? null,
                'unidad_medida_id' => $unidad?->id,
            ], static fn ($dato): bool => $dato !== null);
            $extra = [
                'existencia_inicial' => ['nullable', 'numeric', 'decimal:0,3', 'min:0', 'max:99999999999.999'],
                'stock_minimo' => ['nullable', 'numeric', 'decimal:0,3', 'min:0', 'max:99999999999.999'],
                'lote' => ['nullable', 'string', 'max:100'],
                'caducidad' => ['nullable', 'date_format:Y-m-d'],
                'categoria' => ['nullable', 'string', 'max:200'],
                'departamento' => ['nullable', 'string', 'max:200'],
                'mayoreo_desde_1' => ['nullable', 'required_with:mayoreo_precio_1', 'numeric', 'decimal:0,3', 'min:1.001', 'max:99999999999.999'],
                'mayoreo_desde_2' => ['nullable', 'required_with:mayoreo_precio_2', 'numeric', 'decimal:0,3', 'min:1.001', 'max:99999999999.999'],
                'mayoreo_precio_1' => ['nullable', 'required_with:mayoreo_desde_1', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999.99'],
                'mayoreo_precio_2' => ['nullable', 'required_with:mayoreo_desde_2', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999.99'],
            ];
            $comunes = [$tipo, $manejaLotes, $campos['categoria'] ?? null, $campos['departamento'] ?? null, $campos['iva'] ?? null, $campos['exento_iva'] ?? null];
            if (isset($datosComunes[$nombre]) && $datosComunes[$nombre] !== $comunes) {
                $validacion['nombre'] = 'Las variantes de un producto deben compartir tipo, lotes, categoría, departamento e IVA.';
            }
            $datosComunes[$nombre] = $comunes;
            $validadores = [
                Validator::make($datosProducto, CamposProducto::reglas($tenant, $producto === null, $tipo, $manejaLotes === '1')),
                Validator::make($datosVariante, CamposProductoVariante::reglas($tenant, $variante?->id)),
                Validator::make($campos, $extra),
            ];
            foreach ($validadores as $validador) {
                foreach ($validador->errors()->messages() as $columna => $mensajes) {
                    $validacion[$columna === 'precio_compra' ? 'costo' : $columna] = $mensajes[0];
                }
            }
            if ($tipo === 'servicio' && (isset($campos['existencia_inicial']) || isset($campos['stock_minimo']) || isset($campos['lote']))) {
                $validacion['existencia_inicial'] = 'Los servicios no manejan existencias.';
            }
            if ($validacion !== []) {
                foreach ($validacion as $columna => $mensaje) {
                    $errores[] = ['fila' => $numero, 'columna' => $columna, 'mensaje' => $mensaje];
                }

                continue;
            }

            $existencia = isset($campos['existencia_inicial']) ? Cantidad::numero($campos['existencia_inicial']) : null;
            $minimo = isset($campos['stock_minimo']) ? Cantidad::numero($campos['stock_minimo']) : null;
            $lote = DatosLote::desde($campos['lote'] ?? null, $campos['caducidad'] ?? null);
            if ($existencia !== null && $variante !== null && Kardex::query()->where('variante_id', $variante->id)->exists()) {
                $existencia = null;
                $resumen['avisos'][] = ['fila' => $numero, 'columna' => 'existencia_inicial', 'mensaje' => 'La variante ya tiene movimientos. Usa un conteo para ajustar su existencia.'];
            }
            $escalones = [];
            for ($i = 1; $i <= 2; $i++) {
                if (isset($campos["mayoreo_desde_$i"], $campos["mayoreo_precio_$i"])) {
                    $escalones[$i - 1] = ['cantidad_minima' => $campos["mayoreo_desde_$i"], 'precio' => $campos["mayoreo_precio_$i"]];
                }
            }
            if ($escalones !== []) {
                if ($variante !== null) {
                    $escalones += $this->escalonesDe($variante);
                }
                try {
                    $escalones = NormalizarEscalones::ejecutar($escalones)->escalones;
                } catch (EscalonesInvalidosException $error) {
                    $indice = $error->contexto()['indice'] + 1;
                    $errores[] = ['fila' => $numero, 'columna' => 'mayoreo_precio_'.min(2, $indice), 'mensaje' => $error->getMessage()];

                    continue;
                }
            }
            $datosProducto['maneja_lotes'] = $manejaLotes === '1';
            $categoria = $campos['categoria'] ?? null;
            $departamento = $campos['departamento'] ?? null;
            $accion = match (true) {
                $variante === null => 'crear',
                ! $actualizar => 'omitir',
                $this->cambio($producto, $variante, $datosProducto, $datosVariante, $categoria, $departamento, $idsAtributos, $escalones, $existencia, $minimo, $sucursal) => 'actualizar',
                default => 'omitir',
            };
            $resumen['variantes'][$accion]++;
            $grupo = $producto === null ? 'nombre:'.$nombre : 'producto:'.$producto->id;
            if ($accion !== 'omitir' || ! isset($productosPorAccion[$grupo])) {
                $productosPorAccion[$grupo] = $producto === null ? 'crear' : ($accion === 'omitir' ? 'omitir' : 'actualizar');
            }
            if ($accion !== 'omitir') {
                if ($categoria !== null && ! $categorias->has($categoria) && ! in_array($categoria, $resumen['categorias'], true)) {
                    $resumen['categorias'][] = $categoria;
                }
                if ($departamento !== null && ! $departamentos->has($departamento) && ! in_array($departamento, $resumen['departamentos'], true)) {
                    $resumen['departamentos'][] = $departamento;
                }
            }
            $filas[] = new FilaImportacionCatalogo($datosProducto, $datosVariante, $producto?->id, $variante?->id, $categoria, $departamento, $idsAtributos, $escalones, $existencia, $minimo, $lote->estaVacio() ? null : $lote, $accion);
        }

        if ($cabecera === null) {
            $errores[] = ['fila' => 1, 'columna' => 'nombre', 'mensaje' => 'El archivo está vacío.'];
        }

        foreach ($productosPorAccion as $accion) {
            $resumen[$accion]++;
        }

        return new VistaImportacionCatalogo($filas, $resumen, $errores);
    }

    /**
     * @param  array<string, mixed>  $datosProducto
     * @param  array<string, mixed>  $datosVariante
     * @param  list<int>  $atributos
     * @param  array<int, array{cantidad_minima: string, precio: string}>  $escalones
     */
    private function cambio(?Producto $producto, ProductoVariante $variante, array $datosProducto, array $datosVariante, ?string $categoria, ?string $departamento, array $atributos, array $escalones, int|float|null $existencia, int|float|null $minimo, int $sucursal): bool
    {
        if ($producto === null || $existencia !== null || ($categoria !== null && $producto->categoria?->getAttribute('nombre') !== $categoria)
            || ($departamento !== null && $producto->departamento?->getAttribute('nombre') !== $departamento)) {
            return true;
        }
        foreach ($datosProducto as $campo => $valor) {
            // Precio y costo de la fila son de la variante, no un cambio al padre.
            if (! in_array($campo, ['precio_venta', 'precio_compra'], true) && $producto->getAttribute($campo) != $valor) {
                return true;
            }
        }
        foreach ($datosVariante as $campo => $valor) {
            $actual = $variante->getAttribute($campo);
            if ($campo === 'precio_venta' || $campo === 'costo') {
                $actual ??= $producto->getAttribute($campo === 'costo' ? 'precio_compra' : 'precio_venta');
            }
            if ($actual != $valor) {
                return true;
            }
        }
        if ($atributos !== [] && $variante->valoresAtributo->pluck('atributo_valor_id')->sort()->values()->all() !== $atributos) {
            return true;
        }
        if ($minimo !== null && InventarioStock::query()->where('variante_id', $variante->id)->where('sucursal_id', $sucursal)->value('stock_minimo') != $minimo) {
            return true;
        }
        if ($escalones !== []) {
            return $this->escalonesDe($variante) !== $escalones;
        }

        return false;
    }

    /** @return list<array{cantidad_minima: string, precio: string}> */
    private function escalonesDe(ProductoVariante $variante): array
    {
        return array_values(PrecioEscalon::query()->where('variante_id', $variante->id)->orderBy('cantidad_minima')->get(['cantidad_minima', 'precio'])
            ->map(fn (PrecioEscalon $escalon): array => [
                'cantidad_minima' => (string) $escalon->getAttribute('cantidad_minima'),
                'precio' => (string) $escalon->getAttribute('precio'),
            ])->all());
    }
}
