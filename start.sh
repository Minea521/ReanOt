#!/bin/bash
set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}== Rean-ot PROD ==${NC}"

cd "$(dirname "$0")"

if [ ! -f "./rean-ot-backend/.env" ]; then
    echo -e "${YELLOW}Creating backend .env from .env.example...${NC}"
    cp ./rean-ot-backend/.env.example ./rean-ot-backend/.env
fi

docker compose -f docker-compose.prod.yml up -d --build

echo -e "${GREEN}✅ Prod started!${NC}"
echo -e "  Frontend : http://localhost:8088"
echo -e "  Backend  : http://localhost:3000"
echo -e "  MinIO    : http://localhost:9003  (minioadmin / minioadmin123)"
echo -e "  DB       : localhost:5434         (reanot / reanot_secret)"