#!/bin/sh
set -eu

repository_root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
demo_root_base=${TMPDIR:-/tmp}
demo_root=$(mktemp -d "$demo_root_base/orchestra-demo.XXXXXX")

cleanup() {
  if [ -d "$demo_root" ]; then
    rm -r -- "$demo_root"
  fi
}
trap cleanup EXIT HUP INT TERM

cd "$repository_root"

printf '\n%s\n' "1/5 Validate the typed manifest"
node dist/cli.js manifest validate

printf '\n%s\n' "2/5 Route browser QA to the best capability"
node dist/cli.js route "Run browser QA against the staging website" --host codex \
  >"$demo_root/route.json"
node -e "
  const fs = require('node:fs');
  const value = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
  process.stdout.write(JSON.stringify({
    class: value.decision.classification.primary,
    selected: value.decision.selection.selected.id,
    permission: value.decision.permission.status,
    traceStages: value.trace.map((event) => event.stage)
  }, null, 2) + '\n');
" "$demo_root/route.json"

printf '\n%s\n' "3/5 Show that deployment execution fails closed"
if node dist/cli.js route "Deploy the current build to production" --execute \
  >"$demo_root/blocked.json"; then
  printf '%s\n' "unexpected: deployment was allowed" >&2
  exit 1
fi
node -e "
  const fs = require('node:fs');
  const value = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
  process.stdout.write(JSON.stringify(value.decision.permission, null, 2) + '\n');
" "$demo_root/blocked.json"

printf '\n%s\n' "4/5 Compare forty reproducible tasks"
node dist/cli.js eval >"$demo_root/eval.json"
node -e "
  const fs = require('node:fs');
  const report = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
  for (const row of report) {
    process.stdout.write(
      row.strategy.padEnd(10) + ' coverage=' + String(row.coverage).padEnd(6) +
      ' classification=' + row.classificationAccuracy + '\n'
    );
  }
" "$demo_root/eval.json"

printf '\n%s\n' "5/5 Generate all four host configurations"
node dist/cli.js generate --output "$demo_root/generated" >"$demo_root/generated.json"
node -e "
  const fs = require('node:fs');
  const value = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
  process.stdout.write(String(value.files.length) + ' generated files\n');
" "$demo_root/generated.json"

printf '\n%s\n' "Demo complete."
