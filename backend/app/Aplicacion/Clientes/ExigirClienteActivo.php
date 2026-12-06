<?php

declare(strict_types=1);

namespace App\Aplicacion\Clientes;

use App\Modules\Crm\Exceptions\ClienteInactivoException;
use App\Modules\Crm\Models\Cliente;

final class ExigirClienteActivo
{
    public static function ejecutar(int $tenantId, int $clienteId): Cliente
    {
        $cliente = Cliente::sinTenant()->where('tenant_id', $tenantId)->whereKey($clienteId)->lockForUpdate()->firstOrFail();
        if (! $cliente->getAttribute('activo') && ! $cliente->getAttribute('es_sistema')) {
            throw new ClienteInactivoException;
        }

        return $cliente;
    }
}
