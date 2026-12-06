<?php

declare(strict_types=1);

namespace App\Modules\CuentasCobrar\Http\Resources;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Crédito disponible de un cliente (TPV-A4a): límite de Crm menos el saldo pendiente de sus
 * cuentas por cobrar, sin bajar de cero. El público general y los clientes sin límite no tienen.
 */
final class CreditoClienteResource extends JsonResource
{
    /** @param array{saldo_pendiente: string, tiene_vencidas: bool} $situacion */
    public function __construct(Cliente $cliente, private readonly array $situacion)
    {
        parent::__construct($cliente);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $cliente = $this->resource;
        if (! $cliente instanceof Cliente) {
            throw new \LogicException('Se requiere un cliente.');
        }

        $limite = $cliente->getAttribute('limite_credito');
        $cero = Dinero::desde('0');
        $disponible = $limite === null || $cliente->getAttribute('es_sistema')
            ? $cero
            : Dinero::desde((string) $limite)->restar(Dinero::desde($this->situacion['saldo_pendiente']));

        return [
            'credito_disponible' => DecimalApi::dinero(($disponible->comparar($cero) > 0 ? $disponible : $cero)->aCadena()),
            'tiene_cuentas_vencidas' => $this->situacion['tiene_vencidas'],
        ];
    }
}
