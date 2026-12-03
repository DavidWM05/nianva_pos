#!/usr/bin/env bash
set -euo pipefail

salida=$1
cabeza=$2
base=$3

mkdir -p /workspace "$RUNNER_TEMP"
cd /workspace
git init -q
git unpack-objects -q < "$salida/git.pack"
git checkout -q --detach "$cabeza"
git update-ref refs/ci-local/base "$base"
git config core.autocrlf input
git config core.filemode false

while IFS= read -r -d '' ruta; do
  rm -f -- "$ruta"
done < "$salida/borrados"

tar -xf "$salida/arbol.tar"
git add -A
git checkout-index --all --force
