FROM node:24-alpine AS deps
WORKDIR /booking-crm
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:24-alpine AS builder
WORKDIR /booking-crm
COPY --from=deps /booking-crm/node_modules ./node_modules
COPY . .

ENV DOCKER_BUILD=true
RUN mkdir -p public
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /booking-crm

ENV NODE_ENV=production

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=builder /booking-crm/public ./public
COPY --from=builder --chown=nextjs:nodejs /booking-crm/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /booking-crm/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000 HOSTNAME=0.0.0.0

CMD ["node", "server.js"]
