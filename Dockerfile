# Build de React / Vite
FROM node:22-alpine AS build
WORKDIR /app

# Dependencias para la caché de capas de Docker
COPY package*.json ./
RUN npm ci

# Copia el código fuente
COPY . .

# Recibe las variables desde GitHub Actions y las incrusta en el bundle
ARG VITE_API_URL
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

RUN npm run build

# Servidor web ligero sin privilegios de root
FROM nginxinc/nginx-unprivileged:alpine

ENV PORT=8080

# Copia la configuración limpia de Nginx para SPA y los archivos estáticos compilados
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:${PORT}/ >/dev/null || exit 1