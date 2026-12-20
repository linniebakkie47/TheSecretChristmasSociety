#!/bin/sh
cd "$(dirname "$0")" || exit 1
echo 'Open http://127.0.0.1:8000/ in je browser. Stop met Ctrl+C.'
exec python3 server.py
