# Online version of Orbit Share (website + sharing server)
FROM node:22-alpine
WORKDIR /app
COPY server/package*.json server/
RUN cd server && npm ci --omit=dev
COPY server server
COPY web web
ENV MODE=public TRUST_PROXY=1 PORT=8080 MAX_FILE_MB=1024
EXPOSE 8080
CMD ["node", "server/hub.js"]
