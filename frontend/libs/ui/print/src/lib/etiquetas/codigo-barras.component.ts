import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, input, OnChanges, ViewChild } from '@angular/core';
import JsBarcode from 'jsbarcode';

import { formatoCodigo } from './etiquetas';

@Component({
  selector: 'ui-codigo-barras',
  standalone: true,
  template: '<svg #grafico role="img" [attr.aria-label]="codigo()"></svg>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodigoBarrasComponent implements AfterViewInit, OnChanges {
  readonly codigo = input.required<string>();
  @ViewChild('grafico') private grafico?: ElementRef<SVGSVGElement>;

  ngAfterViewInit(): void { this.pintar(); }
  ngOnChanges(): void { this.pintar(); }

  private pintar(): void {
    const svg = this.grafico?.nativeElement;
    if (!svg) return;
    svg.replaceChildren();
    JsBarcode(svg, this.codigo(), {
      format: formatoCodigo(this.codigo()),
      width: 1.5,
      height: 30,
      margin: 4,
      fontSize: 12,
      valid: () => undefined,
    });
  }
}
