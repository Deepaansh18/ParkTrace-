# Google Cloud Run Public Deployment Guide

**ParkTrace** is a self-contained static SPA built with React, TypeScript, Vite, and Tailwind CSS. All parking sessions, slot states, and preferences persist in browser `localStorage` without requiring a paid database or external API keys.

## 1. Local Production Build

```bash
npm install
npm run build
```

This generates the optimized static bundle inside `dist/` (including all generated images copied to `dist/src/assets/images/`).

## 2. Container Configuration (`Dockerfile`)

Create a multi-stage `Dockerfile` at the repository root to serve the Vite production build on Cloud Run's required `PORT` (`8080`):

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
RUN printf 'server {\n\
  listen 8080;\n\
  server_name _;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

## 3. Deploy to Google Cloud Run

```bash
gcloud run deploy wheres-my-car \
  --source . \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080
```

## 4. Browser Permissions Notes

- **HTTPS Required**: Cloud Run automatically provisions HTTPS, which enables the live camera QR scanner (`html5-qrcode`), Geolocation API (outdoor facility approach), Web Share API, and Browser Notifications.
- **Indoor Positioning Transparency**: Underground concrete blocks satellite GPS. Indoor positioning uses QR pillar checkpoints (`B2-ZB-15`, `B1-ZA-05`, etc.) and a Dijkstra shortest-path wayfinding graph.
