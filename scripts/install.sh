#!/bin/sh
set -eu

usage() {
  printf '%s\n' "Usage: scripts/install.sh --prefix <directory> [local-package-or-orchestra-router@version]"
}

fail() {
  printf '%s\n' "orchestra installer: $*" >&2
  exit 2
}

prefix=${ORCHESTRA_INSTALL_PREFIX:-}
package_spec=.

while [ "$#" -gt 0 ]; do
  case "$1" in
    --help|-h)
      usage
      exit 0
      ;;
    --prefix)
      [ "$#" -ge 2 ] || fail "--prefix requires a directory"
      prefix=$2
      shift 2
      ;;
    --*)
      fail "unknown option: $1"
      ;;
    *)
      package_spec=$1
      shift
      ;;
  esac
done

[ -n "$prefix" ] || fail "--prefix is required (or set ORCHESTRA_INSTALL_PREFIX)"

case "$package_spec" in
  http://*|https://*|git://*|git+*|ssh://*)
    fail "remote package URLs are not accepted; download and verify a release archive first"
    ;;
  -*)
    fail "package spec must not start with a dash"
    ;;
esac

if [ ! -e "$package_spec" ]; then
  if ! printf '%s\n' "$package_spec" | LC_ALL=C grep -Eq \
    '^orchestra-router@[0-9]+\.[0-9]+\.[0-9]+$'; then
    fail "package must be a local path or an exact orchestra-router@x.y.z version"
  fi
fi

mkdir -p "$prefix"
npm install --global --ignore-scripts --prefix "$prefix" -- "$package_spec"

if [ ! -x "$prefix/bin/orchestra" ]; then
  fail "installation completed but $prefix/bin/orchestra is missing"
fi

printf '%s\n' "Installed orchestra at $prefix/bin/orchestra"
