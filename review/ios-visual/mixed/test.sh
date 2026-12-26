#!/bin/sh
set -eu
python3 -m http.server 8125 --bind 127.0.0.1 &
pid=$!
trap 'kill "$pid"' EXIT
sleep 1
node tap.js
