# ── Build stage ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependencias primero (aprovecha caché de capas)
COPY package.json ./
RUN npm install --legacy-peer-deps

# Copiar código fuente
COPY . .

# Variables de entorno de Vite (se sustituyen en tiempo de build)
ARG VITE_API_URL=http://localhost:8000
ARG VITE_APP_BASE_NAME=/
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_BASE_NAME=$VITE_APP_BASE_NAME

RUN npm run build

# ── Runtime stage ─────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine

# envsubst viene incluido en nginx:alpine (paquete gettext)
RUN apk add --no-cache gettext

# Template de configuración nginx (${API_UPSTREAM} se reemplaza en runtime)
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Entrypoint que aplica envsubst y arranca nginx
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

ENTRYPOINT ["/docker-entrypoint.sh"]
