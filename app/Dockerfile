
# Use an official Node.js runtime
FROM node:22-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Document application port
EXPOSE 3000

# Start the application
CMD ["node", "server.js"]
