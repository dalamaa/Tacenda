#!/bin/sh
set -eu

port="3001"
existing="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
if [ -n "$existing" ]; then
  echo "Tacenda cannot start: port $port is already listening (PID(s): $existing)." >&2
  exit 1
fi

exec next dev --hostname 127.0.0.1 --port "$port"
