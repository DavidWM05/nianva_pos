<?php

namespace App\Modules\Crm\Http\Controllers;

use App\Aplicacion\Crm\DesactivarCliente;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Exceptions\ClienteSistemaException;
use App\Modules\Crm\Http\Requests\GuardarClienteRequest;
use App\Modules\Crm\Http\Resources\ClienteResource;
use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Primer modulo real conectado al shell (ver frontend nucleo-data-table +
 * DynamicFormComponent). Contrato de paginacion pensado para
 * DataTableLazyEvent del frontend: page/rows/sort_field/sort_order,
 * filtro_<campo> por cada columna filtrable.
 */
class ClienteController extends Controller
{
    private const CAMPOS_ORDENABLES = ['nombre', 'documento_fiscal', 'fecha_registro'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre, RFC, documento fiscal o telefono.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: nombre, documento_fiscal o fecha_registro.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre del cliente.')]
    #[QueryParameter('filtro_documento_fiscal', type: 'string', description: 'Documento fiscal del cliente.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('filtro_fecha_registro_desde', type: 'string', format: 'date', description: 'Fecha de registro desde.')]
    #[QueryParameter('filtro_fecha_registro_hasta', type: 'string', format: 'date', description: 'Fecha de registro hasta.')]
    public function index(Request $request)
    {
        // El frontend oculta "Nuevo cliente" y las acciones de editar
        // segun esto -- reacciona a lo que dice el backend, nunca a una
        // lista de roles hardcodeada en el cliente. Va en meta.permisos.
        $listado = Listado::aplicar(
            $request,
            Cliente::query(),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => [
                    'nombre' => 'like',
                    'documento_fiscal' => 'like',
                    'activo' => '=',
                    'fecha_registro' => ['operador' => 'rango_fechas'],
                ],
                'busqueda' => ['nombre', 'documento_fiscal', 'rfc', 'telefono'],
                'filtros_por_defecto' => ['activo' => true],
            ],
            $this->permisosDe($request),
        );

        return ClienteResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    // El frontend oculta "Nuevo cliente" y las acciones de editar
    // segun esto -- reacciona a lo que dice el backend, nunca a una
    // lista de roles hardcodeada en el cliente. Va aqui (en vez de
    // exigir una llamada de sondeo aparte, como el 403 de
    // /api/configuracion-seguridad) porque la lista YA se pide
    // siempre al entrar a la pantalla.
    // Correccion (UI19-H6c1a): Listado arma meta.permisos; el motivo para no sondear sigue igual.
    /**
     * @return array{crear: bool, editar: bool, eliminar: bool}
     */
    private function permisosDe(Request $request): array
    {
        $usuario = $request->user();

        return [
            'crear' => $usuario->tienePermiso('clientes.crear'),
            'editar' => $usuario->tienePermiso('clientes.editar'),
            'eliminar' => $usuario->tienePermiso('clientes.eliminar'),
        ];
    }

    /**
     * Incluye 'permisos' igual que index() -- la vista de registro se
     * puede alcanzar tambien navegando directo a /crm/clientes/{id}, no
     * solo desde el boton "editar" de la lista, asi que necesita su propia
     * forma de saber si debe mostrar el formulario como editable.
     */
    public function show(Request $request, Cliente $cliente)
    {
        $usuario = $request->user();

        return response()->json([
            'data' => new ClienteResource($cliente),
            'meta' => [
                'permisos' => [
                    'editar' => $usuario->tienePermiso('clientes.editar'),
                    'eliminar' => $usuario->tienePermiso('clientes.eliminar'),
                ],
            ],
        ]);
    }

    public function store(GuardarClienteRequest $request)
    {
        $datos = $request->toDto()->datosPresentes();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        // Explicito en vez de confiar en el default de la columna -- el
        // modelo en memoria no se recarga solo tras create(), asi que el
        // recurso devuelto en la misma respuesta reflejaria null si no se
        // pasa aqui.
        $datos['activo'] = true;
        $datos['es_sistema'] = false;

        // response()->json($resource) NO aplica el wrap "data" que si aplica
        // devolver el resource directamente -- ->response() si lo respeta,
        // manteniendo el mismo shape que show()/update()/desactivar().
        $cliente = Cliente::create($datos);

        return (new ClienteResource($cliente))->response()->setStatusCode(201);
    }

    public function update(GuardarClienteRequest $request, Cliente $cliente)
    {
        $this->rechazarSiEsSistema($cliente);

        $cliente->update($request->toDto()->datosPresentes());

        return new ClienteResource($cliente);
    }

    /**
     * Soft: nunca DELETE fisico -- solo apaga `activo`. "Publico General"
     * (es_sistema) esta protegido tanto aqui como en el frontend (ver
     * ClientesListComponent), pero esta es la barrera real: un cliente
     * distinto al frontend oficial no puede desactivarlo solo porque el
     * boton estaba oculto.
     */
    public function desactivar(Cliente $cliente, DesactivarCliente $action)
    {
        return new ClienteResource($action->ejecutar($cliente));
    }

    private function rechazarSiEsSistema(Cliente $cliente): void
    {
        if ($cliente->es_sistema) {
            throw new ClienteSistemaException((int) $cliente->getKey());
        }
    }
}
