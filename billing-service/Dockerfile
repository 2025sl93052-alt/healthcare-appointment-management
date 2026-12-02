# Base image: node:20-alpine -- small, official, Node.js 20 LTS pre-installed.
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3003
CMD ["node", "server.js"]
