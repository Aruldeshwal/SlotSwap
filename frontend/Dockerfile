# Stage 1: Build the React application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Bake build-time Vite configuration (defaults to Nginx reverse-proxy /api)
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Copy source code and build the Vite app
COPY . .
RUN npm run build

# Stage 2: Use a lightweight Nginx server to serve the static assets
FROM nginx:alpine AS final

# Copy build output from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy the custom Nginx configuration for client-side routing and API/Socket proxying
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
