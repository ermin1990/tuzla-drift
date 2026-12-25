FROM node:22-alpine
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev --no-fund --no-audit
COPY server/server.js ./
COPY igra.html igra.js igra3d.js ukljuceno.js mapa.js mapa-rub.js mapa-gornja.js mapa-zgrade.js mapa-teren.js /app/
COPY slike/podijeli.jpg slike/ikona.svg /app/slike/
COPY slike/reklame /app/slike/reklame/
ENV HOST=0.0.0.0 PORT=8090 PROXY=1
USER node
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=4s CMD wget -qO- http://127.0.0.1:8090/zdravo || exit 1
CMD ["node","server.js"]
