#!/bin/bash

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Stopping Rean-ot PROD...${NC}"

cd "$(dirname "$0")"

# Pass -v to also wipe volumes: ./stop.sh -v
docker compose -f docker-compose.prod.yml down "$@"

echo -e "${GREEN}✅ Prod stopped.${NC}"