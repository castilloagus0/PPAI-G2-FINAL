# ---- Etapa 1: dependencias ----
# sqlite3 es un módulo nativo: si no hay binario precompilado para la
# plataforma, npm lo compila. Las herramientas de compilación quedan sólo
# en esta etapa y no llegan a la imagen final.
FROM node:22-trixie-slim AS dependencias
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- Etapa 2: ejecución ----
FROM node:22-trixie-slim
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    DB_STORAGE=/app/data/ppai.sqlite

COPY --from=dependencias /app/node_modules ./node_modules
COPY package.json ./
COPY clases ./clases
COPY gestor ./gestor
COPY pantalla ./pantalla
COPY visor ./visor
COPY persistencia ./persistencia
COPY server.js ./

# La base SQLite vive en un volumen para sobrevivir a reinicios y recreaciones
# del contenedor. El proceso corre como usuario sin privilegios «node».
RUN mkdir -p /app/data && chown node:node /app/data
USER node
VOLUME ["/app/data"]

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:'+process.env.PORT+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
