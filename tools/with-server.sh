#!/bin/sh
# Runs one command against a throwaway copy of the app on a free localhost port, and always stops the server after,
# even if the command fails or is cancelled (Marcus, 29 Nov: test servers were left running and warmed the Mac).
# Use: sh tools/with-server.sh node my-test.cjs      (the command gets the address in $BASE)
cd "$(dirname "$0")/../public" || exit 1
PORT=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT INT TERM
sleep 0.5
cd - >/dev/null || exit 1
BASE="http://127.0.0.1:$PORT" "$@"
