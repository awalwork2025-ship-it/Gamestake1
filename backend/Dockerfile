FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 3001

# Run migrations and start server
# Note: For production, consider running migrations separately via ECS task
CMD ["sh", "-c", "npm run migrate:up || true && npm start"]
