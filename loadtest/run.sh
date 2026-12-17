#!/usr/bin/env bash
# Runs the booking rush once per strategy and prints a comparison.
#   cd loadtest && ./run.sh [buyers] [seats] [strategies...]
# Uses port 4001, so it doesn't touch your dev server on 4000.
set -euo pipefail
cd "$(dirname "$0")"

BUYERS=${1:-2000}
SEATS=${2:-100}
shift 2 || true
STRATEGIES=${*:-naive row_lock atomic redis_lock}
PORT=4001
ENV_FILE=../.env

for strategy in $STRATEGIES; do
  node --env-file=$ENV_FILE seed.js "$BUYERS" "$SEATS" > /dev/null

  # Start the API with this strategy. Request logs off, they'd slow the test down.
  PORT=$PORT BOOKING_STRATEGY=$strategy LOG_LEVEL=warn \
    node --env-file=$ENV_FILE ../api/src/server.js > "server-$strategy.log" 2>&1 &
  server_pid=$!
  until curl -s "localhost:$PORT/health" > /dev/null; do sleep 0.2; done

  k6_result=$(docker run --rm --network host -v "$PWD:/scripts" grafana/k6:0.57.0 \
    run --quiet /scripts/booking.k6.js -e BASE_URL="http://localhost:$PORT" 2>/dev/null | grep '^RESULT' | cut -d' ' -f2)
  db_result=$(node --env-file=$ENV_FILE report.js | cut -d' ' -f2)

  kill "$server_pid"; wait "$server_pid" 2>/dev/null || true

  echo "$strategy $k6_result $db_result"
done
