# hello-angular — Angular 17 Frontend

A polished Angular landing page for the Ubuntu Docker Full-Stack Lab. Calls the ASP.NET Core HelloApi backend through Nginx.

## Features
- Live health check — polls `/api/health` on load and every 30 seconds
- Interactive `/api/hello?name=` call with a name input
- Server info card showing runtime, OS, uptime from `/api/info`
- Dark theme UI

## Local development (requires Node.js 20+)

Start the .NET API first (on port 5000), then:

```bash
npm install
npm start          # ng serve with proxy to localhost:5000
# Open http://localhost:4200
```

`proxy.conf.json` forwards `/api/*` to `http://localhost:5000` during dev, so no CORS issues.

## Inside the Ubuntu Docker container (lab steps 18–22)

```bash
cd /workspace
git clone <this-repo-url>
cd hello-angular

npm install
ng build --configuration production

# Copy to Nginx web root
rm -rf /var/www/html/*
mkdir -p /var/www/html/angular
cp -r dist/hello-angular/* /var/www/html/angular/
```

## How the API URL works

In `src/app/services/api.service.ts`:
```typescript
const BASE = '/api';
```

This relative path means:
- In dev: proxied by `proxy.conf.json` → `http://localhost:5000`
- In Docker: Nginx `location /api/` → `proxy_pass http://127.0.0.1:5000/`

No environment changes needed when deploying.
