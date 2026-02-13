#!/bin/bash
set -e
echo "=== Blind Spot — Starting Up ==="
echo "Installing server dependencies..."
npm install --production
echo "Installing client dependencies..."
cd client && npm install && cd ..
echo "Building client..."
cd client && npx vite build && cd ..
echo "Seeding database..."
node server/seed.js
echo "Starting server on port 3000..."
node server/index.js
