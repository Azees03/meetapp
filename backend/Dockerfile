FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

# We will mount the rest of the files via volumes in development/docker-compose,
# but it's good practice to copy them for a standalone build.
COPY . .

EXPOSE 3000

CMD ["npm", "start"]
