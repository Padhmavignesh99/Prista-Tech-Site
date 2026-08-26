FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /app/dist/iot-ecommerce ./dist/iot-ecommerce
EXPOSE 4000
USER node
CMD ["node", "dist/iot-ecommerce/server/server.mjs"]
