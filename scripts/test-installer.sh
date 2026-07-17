#!/bin/sh
set -eu

repository_root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
test_root_base=${TMPDIR:-/tmp}
test_root=$(mktemp -d "$test_root_base/orchestra-installer.XXXXXX")

cleanup() {
  if [ -d "$test_root" ]; then
    rm -r -- "$test_root"
  fi
}
trap cleanup EXIT HUP INT TERM

mkdir -p "$test_root/package"
(
  cd "$repository_root"
  npm pack --ignore-scripts --pack-destination "$test_root/package" >/dev/null
)

set -- "$test_root"/package/orchestra-router-*.tgz
[ "$#" -eq 1 ] || {
  printf '%s\n' "installer test: expected one package archive" >&2
  exit 1
}

sh "$repository_root/scripts/install.sh" --prefix "$test_root/prefix" "$1" >/dev/null
"$test_root/prefix/bin/orchestra" help >/dev/null
"$test_root/prefix/bin/orchestra" manifest validate \
  --manifest "$repository_root/orchestra.manifest.json" >/dev/null

printf '%s\n' "installer test passed"
