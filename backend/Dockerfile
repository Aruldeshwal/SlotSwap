# backend/Dockerfile

# Stage 1: Build the TypeScript application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm install

# Copy source code and build TypeScript to JavaScript
COPY . .
RUN npm run build 

# Stage 2: Create a slim production image
FROM node:20-alpine AS final

WORKDIR /app

# Copy only production dependencies and built code
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
# We rely on docker-compose to pass the ENV variables, no need for .env here

# Set the entry command
CMD ["node", "dist/server.js"]