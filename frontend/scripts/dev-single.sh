#!/bin/sh
set -eu

port="3001"
lock_dir="/tmp/tacenda-stellar-privacy-next.lock"

acquire_lock() {
  if mkdir "$lock_dir" 2>/dev/null; then
    printf '%s\n' "$$" > "$lock_dir/pid"
    return
  fi

  owner="$(cat "$lock_dir/pid" 2>/dev/null || true)"
  if [ -n "$owner" ] && kill -0 "$owner" 2>/dev/null; then
    echo "Tacenda cannot start: another Next.js lifecycle process is active (PID $owner)." >&2
    exit 1
  fi

  rm -f "$lock_dir/pid"
  rmdir "$lock_dir" 2>/dev/null || true
  if ! mkdir "$lock_dir" 2>/dev/null; then
    echo "Tacenda cannot start: could not acquire the Next.js lifecycle lock." >&2
    exit 1
  fi
  printf '%s\n' "$$" > "$lock_dir/pid"
}

release_lock() {
  rm -f "$lock_dir/pid"
  rmdir "$lock_dir" 2>/dev/null || true
}

trap 'release_lock; exit 143' HUP INT TERM
acquire_lock

existing="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
if [ -n "$existing" ]; then
  release_lock
  echo "Tacenda cannot start: port $port is already listening (PID(s): $existing)." >&2
  exit 1
fi

set +e
next dev --hostname 127.0.0.1 --port "$port"
status="$?"
set -e
release_lock
exit "$status"
