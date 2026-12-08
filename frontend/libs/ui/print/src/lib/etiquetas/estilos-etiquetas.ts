// Medidas físicas de etiquetas adhesivas para carta y papel térmico.
export const ESTILOS_ETIQUETAS = `
ui-etiquetas { display: block; }
/* Cubre el píxel de redondeo del borde térmico en la vista previa. */
ui-etiquetas:has(> .ui-etiquetas--termica) { background: #fff; outline: 1px solid #fff; }
.ui-etiquetas { color-scheme: only light; color: #000; background: #fff; font: 9pt system-ui, sans-serif; overflow: auto; }
.ui-etiquetas__hoja { display: grid; grid-template-columns: repeat(3, 66.7mm); grid-auto-rows: 25.4mm; width: max-content; margin: 0 auto; }
.ui-etiquetas__etiqueta { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; padding: 1mm 2mm; text-align: center; }
.ui-etiquetas__etiqueta strong { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-etiquetas__etiqueta svg { display: block; height: 11mm; width: auto; max-width: 100%; }
.ui-etiquetas--termica { display: flow-root; overflow: visible; }
.ui-etiquetas--termica .ui-etiquetas__hoja { grid-template-columns: 50mm; grid-auto-rows: 25mm; margin-bottom: 1mm; }
@media print {
  body { margin: 0; }
  .ui-etiquetas { overflow: visible; }
  .ui-etiquetas__hoja { break-inside: avoid; }
  .ui-etiquetas__hoja + .ui-etiquetas__hoja { break-before: page; }
  .ui-etiquetas:not(.ui-etiquetas--termica) .ui-etiquetas__hoja { margin-top: 12.7mm; }
  .ui-etiquetas--termica .ui-etiquetas__hoja { margin: 0; }
}
`;
