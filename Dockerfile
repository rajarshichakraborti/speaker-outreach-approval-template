FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY bot ./bot
COPY src ./src
CMD ["npm", "start"]
