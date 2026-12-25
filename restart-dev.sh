#!/bin/bash

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}====================================${NC}"
echo -e "${CYAN} Restarting Rean-ot DEV Environment ${NC}"
echo -e "${CYAN}====================================${NC}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

./stop-dev.sh
./start-dev.sh

echo -e "${GREEN}✅ Restart complete!${NC}"
