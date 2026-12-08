<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class ProductoDto
{
    /**
     * @param  list<string>  $presentes
     */
    public function __construct(
        public string $nombre,
        public ?string $descripcion,
        public ?int $categoriaId,
        public ?int $departamentoId,
        public ?float $precioCompra,
        public ?float $precioVenta,
        public ?string $imagenUrl,
        public ?bool $noResurtible,
        public ?bool $sinDescuento,
        private array $presentes,
        public ?string $tasaIva = null,
        public ?bool $exentoIva = null,
        public ?bool $manejaLotes = null,
        public ?int $diasAvisoCaducidad = null,
        public ?string $tipo = null,
    ) {}

    /** @param array<string,mixed> $v */
    public static function desdeDatos(array $v): self
    {
        return new self(
            nombre: (string) $v['nombre'],
            descripcion: isset($v['descripcion']) ? (string) $v['descripcion'] : null,
            categoriaId: isset($v['categoria_id']) ? (int) $v['categoria_id'] : null,
            departamentoId: isset($v['departamento_id']) ? (int) $v['departamento_id'] : null,
            precioCompra: isset($v['precio_compra']) ? (float) $v['precio_compra'] : null,
            precioVenta: isset($v['precio_venta']) ? (float) $v['precio_venta'] : null,
            imagenUrl: isset($v['imagen_url']) ? (string) $v['imagen_url'] : null,
            noResurtible: isset($v['no_resurtible']) ? (bool) $v['no_resurtible'] : null,
            sinDescuento: isset($v['sin_descuento']) ? (bool) $v['sin_descuento'] : null,
            presentes: array_keys($v),
            tasaIva: isset($v['tasa_iva']) ? (string) $v['tasa_iva'] : null,
            exentoIva: isset($v['exento_iva']) ? (bool) $v['exento_iva'] : null,
            manejaLotes: isset($v['maneja_lotes']) ? (bool) $v['maneja_lotes'] : null,
            diasAvisoCaducidad: isset($v['dias_aviso_caducidad']) ? (int) $v['dias_aviso_caducidad'] : null,
            tipo: $v['tipo'] ?? null,
        );
    }

    /**
     * @return list<string>
     */
    public function camposPresentes(): array
    {
        return $this->presentes;
    }

    /**
     * @return array<string, mixed>
     */
    public function datosPresentes(): array
    {
        $datos = [];
        if ($this->tipo !== null) {
            $datos['tipo'] = $this->tipo;
        }

        if (in_array('nombre', $this->presentes, true)) {
            $datos['nombre'] = $this->nombre;
        }
        if (in_array('descripcion', $this->presentes, true)) {
            $datos['descripcion'] = $this->descripcion;
        }
        if (in_array('categoria_id', $this->presentes, true)) {
            $datos['categoria_id'] = $this->categoriaId;
        }
        if (in_array('departamento_id', $this->presentes, true)) {
            $datos['departamento_id'] = $this->departamentoId;
        }
        if (in_array('precio_compra', $this->presentes, true)) {
            $datos['precio_compra'] = $this->precioCompra;
        }
        if (in_array('precio_venta', $this->presentes, true)) {
            $datos['precio_venta'] = $this->precioVenta;
        }
        if (in_array('imagen_url', $this->presentes, true)) {
            $datos['imagen_url'] = $this->imagenUrl;
        }
        if (in_array('no_resurtible', $this->presentes, true)) {
            $datos['no_resurtible'] = $this->noResurtible;
        }
        if (in_array('sin_descuento', $this->presentes, true)) {
            $datos['sin_descuento'] = $this->sinDescuento;
        }

        if (in_array('tasa_iva', $this->presentes, true)) {
            $datos['tasa_iva'] = $this->tasaIva;
        }

        if (in_array('exento_iva', $this->presentes, true)) {
            $datos['exento_iva'] = $this->exentoIva;
        }

        if (in_array('maneja_lotes', $this->presentes, true)) {
            $datos['maneja_lotes'] = $this->manejaLotes;
        }
        if (in_array('dias_aviso_caducidad', $this->presentes, true)) {
            $datos['dias_aviso_caducidad'] = $this->diasAvisoCaducidad;
        }

        return $datos;
    }
}
