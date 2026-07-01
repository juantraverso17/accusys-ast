#!/bin/sh
set -e

# Sustituir SOLO ${API_UPSTREAM} en el template — las variables de nginx
# ($host, $remote_addr, etc.) quedan intactas porque envsubst recibe
# explícitamente qué variables expandir.
envsubst '${API_UPSTREAM}' \
  < /etc/nginx/templates/default.conf.template \
  > /etc/nginx/conf.d/default.conf

echo "nginx config generado con API_UPSTREAM=${API_UPSTREAM}"

exec nginx -g 'daemon off;'
