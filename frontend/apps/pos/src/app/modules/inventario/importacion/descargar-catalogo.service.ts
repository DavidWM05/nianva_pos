import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DescargaCatalogo, FormatoCatalogo, ImportacionCatalogoService } from '@nianva/domain-inventario';
import { mensajeError, ToastService } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DescargarCatalogoService {
  private readonly documento = inject(DOCUMENT);
  private readonly catalogo = inject(ImportacionCatalogoService);
  private readonly toast = inject(ToastService);

  ejecutar(tipo: DescargaCatalogo, formato: FormatoCatalogo, destruir: DestroyRef, terminar: () => void): void {
    this.catalogo.descargar(tipo, formato).pipe(
      takeUntilDestroyed(destruir),
      finalize(terminar),
    ).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = this.documento.createElement('a');
        enlace.href = url;
        enlace.download = 'productos-' + tipo + '.' + formato;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo descargar el archivo.')),
    });
  }
}
