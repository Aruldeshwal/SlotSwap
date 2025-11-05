# frontend/Dockerfile

# Stage 1: Build the React application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy and install dependencies
COPY package.json package-lock.json ./
RUN npm install

# Copy source code and build the Vite app
COPY . .
RUN npm run build 

# Stage 2: Use a lightweight Nginx server to serve the static assets
FROM nginx:alpine AS final

# Copy build output from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy the custom Nginx configuration for client-side routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose the standard HTTP port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]