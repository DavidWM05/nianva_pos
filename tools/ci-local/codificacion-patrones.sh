texto_para_patrones() {
  case "$1" in
    *.md) sed -E ':a; s/(^|[^\\`])`[^`]+`([^`]|$)/\1 \2/g; ta' -- "$1" ;;
    *) cat -- "$1" ;;
  esac
}

hallazgos_de_patrones() {
  local ruta=$1 linea
  while IFS=: read -r linea _; do
    printf 'Doble codificacion: %s:%s\n' "$ruta" "$linea"
  done < <(texto_para_patrones "$ruta" | LC_ALL=C.UTF-8 grep -nE 'Ã[¡©­³º±‘‰“]|Â[^ -~]' || true)

  while IFS=: read -r linea _; do
    printf '??+letra: %s:%s\n' "$ruta" "$linea"
  done < <(texto_para_patrones "$ruta" | LC_ALL=C grep -nE '\?\?[[:alpha:]]' || true)
}
