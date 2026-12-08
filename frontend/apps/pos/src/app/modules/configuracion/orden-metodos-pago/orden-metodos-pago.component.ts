import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { SesionActualService } from '@nianva/domain-sesion';
import { MetodoPagoService, type MetodoPago } from '@nianva/domain-tpv';
import { SkeletonComponent, ToastService } from '@nianva/ui-feedback';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { SectionComponent } from '@nianva/ui-layout';
import { mensajeError } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

/**
 * D27: el negocio ordena sus métodos de cobro (también Efectivo, Tarjeta y Transferencia, que son
 * globales). El cobro del TPV los ofrece en este orden. Solo con metodos_pago.editar.
 */
@Component({
  selector: 'nucleo-orden-metodos-pago',
  imports: [BtnEnviarComponent, MatIconButton, SectionComponent, SkeletonComponent],
  template: `
    @if (puedeEditar()) {
      <ui-section titulo="Orden de los métodos de cobro">
        @if (metodos(); as lista) {
          <ol>
            @for (metodo of lista; track metodo.id; let primero = $first; let ultimo = $last) {
              <li>
                <span>{{ metodo.nombre }}</span>
                <button matIconButton type="button" [disabled]="primero || enviando()" [attr.aria-label]="'Subir ' + metodo.nombre"
                  (click)="mover(metodo.id, -1)">
                  <i class="pi pi-arrow-up" aria-hidden="true"></i>
                </button>
                <button matIconButton type="button" [disabled]="ultimo || enviando()" [attr.aria-label]="'Bajar ' + metodo.nombre"
                  (click)="mover(metodo.id, 1)">
                  <i class="pi pi-arrow-down" aria-hidden="true"></i>
                </button>
              </li>
            }
          </ol>
          <ui-btn-enviar etiqueta="Guardar orden" [enviando]="enviando()" [deshabilitado]="!cambiado()" (click)="guardar()" />
        } @else {
          <ui-skeleton forma="texto" [lineas]="3" etiqueta="Cargando métodos de cobro" />
        }
      </ui-section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdenMetodosPagoComponent implements OnInit {
  private readonly servicio = inject(MetodoPagoService);
  private readonly sesion = inject(SesionActualService);
  private readonly toast = inject(ToastService);
  private readonly destruir = inject(DestroyRef);

  protected readonly puedeEditar = computed(() => this.sesion.sesion()?.permisos.includes('metodos_pago.editar') ?? false);
  protected readonly metodos = signal<MetodoPago[] | null>(null);
  protected readonly cambiado = signal(false);
  protected readonly enviando = signal(false);

  ngOnInit(): void {
    if (!this.puedeEditar()) return;
    this.servicio.listar().pipe(takeUntilDestroyed(this.destruir)).subscribe({
      next: (metodos) => this.metodos.set(metodos),
      error: (error) => this.toast.error(mensajeError(error, 'No se pudieron cargar los métodos de cobro.')),
    });
  }

  protected mover(id: number, paso: -1 | 1): void {
    const lista = [...(this.metodos() ?? [])];
    const indice = lista.findIndex((metodo) => metodo.id === id);
    const destino = indice + paso;
    if (indice < 0 || destino < 0 || destino >= lista.length) return;
    const [metodo] = lista.splice(indice, 1);
    lista.splice(destino, 0, metodo);
    this.metodos.set(lista);
    this.cambiado.set(true);
  }

  protected guardar(): void {
    const lista = this.metodos();
    if (lista === null || this.enviando()) return;
    this.enviando.set(true);
    this.servicio.ordenar(lista.map((metodo) => metodo.id)).pipe(
      finalize(() => this.enviando.set(false)),
      takeUntilDestroyed(this.destruir),
    ).subscribe({
      next: (metodos) => {
        this.metodos.set(metodos);
        this.cambiado.set(false);
        this.toast.success('Orden de los métodos de cobro guardado.');
      },
      error: (error) => this.toast.error(mensajeError(error, 'No se pudo guardar el orden.')),
    });
  }
}
