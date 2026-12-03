#!/usr/bin/env bash
set -euo pipefail

regla=$1
patrones=()
excepciones=()
while IFS= read -r linea || [[ -n $linea ]]; do
  linea=${linea%$'\r'}
  case "$linea" in
    'documento '*) patrones+=("${linea#documento }") ;;
    'excepcion '*) excepciones+=("${linea#excepcion }") ;;
    ''|'#'*) ;;
    *) exit 1 ;;
  esac
done < "$regla"

hay_cambios=false
while IFS= read -r -d '' ruta; do
  hay_cambios=true
  for excepcion in "${excepciones[@]}"; do
    if [[ $ruta == "$excepcion" ]]; then
      printf '%s\n' false
      exit 0
    fi
  done
  coincide=false
  for patron in "${patrones[@]}"; do
    if [[ $ruta == $patron ]]; then
      coincide=true
      break
    fi
  done
  if [[ $coincide == false ]]; then
    printf '%s\n' false
    exit 0
  fi
done

if [[ -n $ruta ]]; then
  exit 1
fi
printf '%s\n' "$hay_cambios"
