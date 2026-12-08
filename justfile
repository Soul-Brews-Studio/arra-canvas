# canvas: the arra canvas plugin (server side, five scenes, the registry API). `just` lists the recipes.
# ARRA_CORE: a checkout of arra-oracle-v3; tests/core-parity.test.ts compares with its route handlers when it exists.
plugins := env_var_or_default("ARRA_PLUGINS", env_var("HOME") + "/.arra/plugins")

default:
    @just --list

# parse every server file and every page module, and check plugin.json is valid JSON
check:
    bun build --no-bundle index.ts cv-*.ts --outdir /tmp/arra-canvas-check >/dev/null
    for f in *.mjs; do node --check "$f" || exit 1; done
    bun -e 'JSON.parse(require("fs").readFileSync("plugin.json","utf8"))' && echo "ok: server files parse, $(ls *.mjs | wc -l | tr -d ' ') modules parse, plugin.json is JSON"

# the golden answers, the loader contract, the page module and the scene files
test:
    bun test --isolate tests/

# re-record tests/golden/answers.json from a core checkout at or before 12c57cf4 (core dropped its canvas routes after)
golden core="../arra-oracle-v3":
    bun scripts/record-golden.ts {{core}}

# copy this checkout into arra's plugin folder (a no-op when it already is that folder)
install:
    #!/usr/bin/env bash
    set -euo pipefail
    dest="{{plugins}}/canvas"
    if [ "$(cd "$dest" 2>/dev/null && pwd -P)" = "$(pwd -P)" ]; then echo "already installed here: $dest"; exit 0; fi
    mkdir -p "$dest"
    rsync -a --exclude .git --exclude node_modules --exclude tests --exclude scripts ./ "$dest/"
    echo "installed: $dest (arra picks it up without a restart)"

# bump the CalVer version (yy.m.d-alpha.HMM) in plugin.json and package.json; `just calver --check` only prints
calver *ARGS:
    bun scripts/calver.ts {{ARGS}}
