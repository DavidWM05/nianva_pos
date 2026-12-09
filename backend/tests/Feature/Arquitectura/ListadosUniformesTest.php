<?php

namespace Tests\Feature\Arquitectura;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Cotizaciones\Models\Cotizacion;
use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\CuentasPagar\Models\CuentaPagar;
use App\Modules\Delivery\Models\Pedido;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\GiftCards\Models\GiftCard;
use App\Modules\Inventario\Models\Atributo;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Compra;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\NotasCredito\Models\NotaCredito;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Precios\Models\Cupon;
use App\Modules\Precios\Models\ListaPrecio;
use App\Modules\Precios\Models\ReglaPrecio;
use App\Modules\Prestamos\Models\Prestamo;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use App\Modules\Tpv\Models\VentaSuspendida;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use App\Modules\VentasPlazos\Models\PlanPagoCliente;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ListadosUniformesTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<string> */
    private const PENDIENTES = [];

    /**
     * Endpoints index que no son listados paginados reales y por eso quedan
     * fuera del contrato uniforme. No son deuda pendiente: su contrato actual
     * es intencional y tiene otro consumidor.
     *
     * @var list<string>
     */
    private const EXENTAS = [
        // Visor embebido por registro (tabla + registro); el navegador global
        // vive en /auditoria/global y ya usa Listado.
        'api/v1/auditoria',
        // Lista pequena de dispositivos del propio usuario, sin paginacion ni
        // filtros; su consumidor es la pantalla de seguridad de la sesion.
        'api/v1/dispositivos-confiables',
        // Catalogo plano fijo para el checklist de asignacion de permisos de
        // un rol; paginarlo romperia ese consumidor.
        'api/v1/permisos',
        // Selector plano del formulario de Usuario, no un listado paginado.
        // Su pantalla de administracion vive en /administracion/sucursales y
        // ya usa Listado.
        'api/v1/sucursales',
    ];

    public function test_los_listados_no_pendientes_cumplen_el_contrato(): void
    {
        $token = 'unico-'.bin2hex(random_bytes(5));
        $this->crearDatosDePrueba($token);

        $rutasIndex = collect(Route::getRoutes())
            ->filter(fn ($route) => in_array('GET', $route->methods(), true)
                && str_starts_with($route->uri(), 'api/v1/')
                && str_ends_with($route->getActionName(), '@index'))
            ->keyBy(fn ($route) => $route->uri());

        $infracciones = [];

        foreach (self::PENDIENTES as $rutaPendiente) {
            $route = $rutasIndex->get($rutaPendiente);

            if ($route === null) {
                $infracciones[] = "{$rutaPendiente}: PENDIENTES apunta a una ruta index inexistente.";

                continue;
            }

            [$clase] = explode('@', $route->getActionName(), 2);
            $archivo = class_exists($clase) ? (new \ReflectionClass($clase))->getFileName() : false;

            if ($archivo !== false && str_contains((string) file_get_contents($archivo), 'Listado::aplicar')) {
                $infracciones[] = "{$rutaPendiente}: ya usa Listado; quitar de PENDIENTES.";
            }
        }

        $this->assertSame([], $infracciones, implode("\n", $infracciones));

        $rutas = $rutasIndex
            ->keys()
            ->reject(fn (string $ruta) => in_array($ruta, self::PENDIENTES, true) || in_array($ruta, self::EXENTAS, true))
            ->values();

        $this->assertNotEmpty($rutas);

        foreach ($rutas as $ruta) {
            $sinFiltro = $this->getJson($ruta.'?rows=500&sort_field=no-existe&sort_order=desc');
            $sinFiltro->assertOk();

            $json = $sinFiltro->json();
            $this->assertIsArray($json['meta'] ?? null);
            $this->assertArrayHasKey('total', $json['meta']);
            $this->assertSame(1, $json['meta']['page']);
            $this->assertSame(100, $json['meta']['rows']);
            $this->assertArrayHasKey('filtros_aplicados', $json['meta']);
            $this->assertArrayHasKey('permisos', $json['meta']);
            $this->assertLessThanOrEqual(100, count($json['data']));

            $nombres = array_values(array_map(
                fn (array $fila): string => (string) ($fila['nombre'] ?? ''),
                $json['data'],
            ));
            $ordenados = $nombres;
            sort($ordenados, SORT_STRING);
            $this->assertSame($ordenados, $nombres, "{$ruta}: no usa el orden por defecto.");

            $conBusqueda = $this->getJson($ruta.'?rows=500&q='.urlencode($token));
            $conBusqueda->assertOk();

            $filtrado = $conBusqueda->json();
            $this->assertSame(1, (int) $filtrado['meta']['total']);
            $this->assertCount(1, $filtrado['data']);
            $this->assertStringContainsString($token, json_encode($filtrado['data'], JSON_THROW_ON_ERROR));
            $this->assertSame($token, $filtrado['meta']['filtros_aplicados']['q'] ?? null);
        }
    }

    public function test_parametros_de_listado_como_arreglo_se_ignoran_sin_error(): void
    {
        $this->crearDatosDePrueba('unico-'.bin2hex(random_bytes(5)));

        foreach (['api/v1/roles', 'api/v1/usuarios'] as $ruta) {
            $respuesta = $this->getJson($ruta.'?q[]=x&filtro_nombre[]=y&sort_field[]=nombre&rows[]=5');

            $respuesta->assertOk();
            $this->assertSame([], $respuesta->json('meta.filtros_aplicados'), "{$ruta}: aplicó un parámetro que llegó como arreglo.");
        }
    }

    private function crearDatosDePrueba(string $token): void
    {
        $tenant = Tenant::factory()->create(['nombre' => 'Nianva Listados']);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);

        $rolAuth = Rol::factory()->create([
            'tenant_id' => $tenant->id,
            'nombre' => 'Auth',
            'es_sistema' => false,
        ]);
        $ids = [];

        foreach (['roles.ver', 'usuarios.ver', 'listas_precio.ver', 'inventario.ver', 'terminales.administrar', 'clientes.ver', 'ventas.ver', 'ventas.crear', 'apartados.ver', 'cuentas_cobrar.ver', 'cuentas_pagar.ver', 'cotizaciones.ver', 'notas_credito.ver', 'gift_cards.ver', 'devoluciones.ver', 'gastos.ver', 'caja.ver', 'ventas_plazos.ver', 'metodos_pago.ver', 'cupones.ver', 'reglas_precio.ver', 'pedidos.ver', 'prestamos.ver'] as $nombre) {
            [$modulo, $accion] = explode('.', $nombre);
            $ids[] = Permiso::firstOrCreate(
                ['nombre' => $nombre],
                ['modulo' => $modulo, 'accion' => $accion],
            )->id;
        }

        $rolAuth->permisos()->attach($ids);

        $auth = Usuario::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Ana',
            'correo' => 'ana-listados@test.com',
        ]);
        $auth->roles()->attach($rolAuth->id);

        Rol::factory()->create([
            'tenant_id' => $tenant->id,
            'nombre' => 'Rol '.$token,
            'es_sistema' => false,
        ]);
        Atributo::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Atributo '.$token]);
        Producto::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Producto '.$token]);
        ConteoInventario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'folio' => $token]);
        Traspaso::factory()->create(['tenant_id' => $tenant->id, 'sucursal_origen_id' => $sucursal->id, 'folio' => $token]);
        InventarioLote::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'codigo' => $token]);
        Categoria::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Categoria '.$token]);
        Departamento::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Departamento '.$token]);
        MotivoAjuste::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Motivo '.$token]);
        MetodoPago::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Metodo '.$token]);
        UnidadMedida::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Unidad '.$token]);
        Cupon::factory()->create(['tenant_id' => $tenant->id, 'codigo' => 'CUP-'.$token, 'nombre' => 'Cupon '.$token]);
        ReglaPrecio::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Regla '.$token]);
        $cliente = Cliente::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Cliente '.$token]);
        Apartado::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'cliente_id' => $cliente->id,
        ]);
        CajaSesion::factory()->create([
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'folio' => $token,
            'estado' => 'cerrada',
        ]);
        $ventaListado = Venta::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'cliente_id' => $cliente->id,
        ]);
        CuentaCobrar::factory()->create([
            'tenant_id' => $tenant->id,
            'venta_id' => $ventaListado->id,
            'cliente_id' => $cliente->id,
        ]);
        $proveedorListado = Proveedor::factory()->create(['tenant_id' => $tenant->id, 'razon_social' => 'Proveedor '.$token]);
        $compraListado = Compra::factory()->create([
            'tenant_id' => $tenant->id,
            'proveedor_id' => $proveedorListado->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'total' => 100,
        ]);
        CuentaPagar::factory()->create([
            'tenant_id' => $tenant->id,
            'compra_id' => $compraListado->id,
            'proveedor_id' => $proveedorListado->id,
        ]);
        Cotizacion::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'cliente_id' => $cliente->id,
        ]);
        VentaSuspendida::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'cliente_id' => $cliente->id,
            'etiqueta' => 'Mesa '.$token,
        ]);
        $clienteNota = Cliente::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Cliente nota']);
        $ventaNota = Venta::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'cliente_id' => $clienteNota->id,
        ]);
        $devolucionNota = Devolucion::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'venta_id' => $ventaNota->id,
            'folio' => 'DEV-'.$token,
        ]);
        NotaCredito::factory()->create([
            'tenant_id' => $tenant->id,
            'cliente_id' => $clienteNota->id,
            'devolucion_id' => $devolucionNota->id,
        ]);
        GiftCard::factory()->create([
            'tenant_id' => $tenant->id,
            'cliente_id' => $cliente->id,
        ]);
        GastoCategoria::factory()->create([
            'tenant_id' => $tenant->id,
            'nombre' => 'Categoría '.$token,
        ]);

        Gasto::factory()->create([
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $auth->id,
            'descripcion' => 'Gasto '.$token,
        ]);
        PlanPagoCliente::factory()->create([
            'tenant_id' => $tenant->id,
            'cliente_id' => $cliente->id,
            'concepto' => 'Plan '.$token,
        ]);
        Pedido::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'cliente_id' => $cliente->id,
            'numero_pedido' => 'PED-'.$token,
        ]);
        Prestamo::factory()->create([
            'tenant_id' => $tenant->id,
            'referencia' => 'PRE-'.$token,
        ]);
        Terminal::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'nombre' => 'Terminal '.$token]);
        Usuario::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Usuario '.$token,
            'correo' => 'unico-'.$token.'@test.com',
        ]);

        for ($i = 1; $i <= 105; $i++) {
            Rol::factory()->create([
                'tenant_id' => $tenant->id,
                'nombre' => sprintf('Rol %03d', $i),
                'es_sistema' => false,
            ]);
            Usuario::factory()->create([
                'tenant_id' => $tenant->id,
                'sucursal_id' => $sucursal->id,
                'nombre' => sprintf('Usuario %03d', $i),
                'correo' => sprintf('usuario-%03d@test.com', $i),
            ]);
        }

        ListaPrecio::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Lista '.$token]);
        ListaPrecio::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Lista general']);

        app(TenantContext::class)->set($tenant);
        $this->actingAs($auth);
    }
}
