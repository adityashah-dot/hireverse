#!/usr/bin/env sh
# Local dev start for macOS/Linux (Windows: start.bat). Production: use the Dockerfile.
set -e
cd "$(dirname "$0")"
if [ ! -d venv ]; then
  python3 -m venv venv
  ./venv/bin/pip install -r requirements.txt
fi
exec ./venv/bin/uvicorn main:app --host 0.0.0.0 --port "${PORT:-8000}" --reload
