#!/bin/sh
# Building outlines and heights -> data/buildings.tsv. Needs uv, curl, unzip and node; downloads about 200 MB.
#   outlines: Overture Maps, mostly East Asian Buildings (doi:10.5281/zenodo.8174931), CC BY 4.0
#   heights:  3D-GloBFP tile 2291 (doi:10.5281/zenodo.15459025), CC BY 4.0
set -eu
here=$(cd "$(dirname "$0")" && pwd); tmp=${1:-$(mktemp -d)}; mkdir -p "$tmp"
[ -f "$tmp/ov.jsonl" ] || uvx overturemaps download --bbox=115.40,38.80,115.62,38.93 -f geojsonseq --type=building -o "$tmp/ov.jsonl"
[ -f "$tmp/h.zip" ] || curl -fsSL https://ndownloader.figshare.com/files/54101528 -o "$tmp/h.zip"
ls "$tmp"/*.shp >/dev/null 2>&1 || unzip -q -d "$tmp" "$tmp/h.zip"
node "$here/merge-buildings.mjs" "$tmp" "$here/../data/buildings.tsv"
