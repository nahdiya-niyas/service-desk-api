#!/bin/sh
set -e

echo "Running Prisma migrations..."
# Call the locally-installed Prisma CLI directly — no npx temp-write needed.
./node_modules/.bin/prisma migrate deploy

echo "Starting server..."
exec node dist/index.js
