FROM node:24-slim
WORKDIR /app
RUN apt-get update && apt-get install -y openssl

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

CMD ["node", "dist/server.js"]
