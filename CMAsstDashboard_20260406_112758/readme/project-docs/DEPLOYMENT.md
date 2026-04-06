# Production Deployment Guide

This guide covers deploying CM Assistant Dashboard with HTTPS/TLS using a reverse proxy.

## Architecture Overview

```
Internet
  │
  ▼ (HTTPS :443)
┌─────────────────┐
│  Reverse Proxy   │  ← TLS termination (Caddy or nginx)
│  (Caddy/nginx)   │
└────────┬────────┘
         │ (HTTP, internal only)
         ├──────────────► FastAPI backend (:8000)
         ├──────────────► Vite/static frontend (:3000 dev / static prod)
         └──────────────► jsreport (:5488)
```

In production the frontend is built to static files and served directly by the reverse proxy. The backend and jsreport run as internal services.

---

## 1. Build the Frontend

```bash
cd frontend
npm ci
npm run build      # outputs to frontend/dist/
```

## 2. Configure the Backend for Production

Create or update `backend/.env`:

```env
DATABASE_URL=sqlite:///../data/cm_dashboard.db
SECRET_KEY=<generate-a-strong-random-key>
CORS_ORIGINS=https://yourdomain.example.com
ENVIRONMENT=production
```

Generate a secret key:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

Run with a production ASGI server:

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
```

> For a systemd service, see the [systemd section](#systemd-services) below.

---

## 3. Option A — Caddy (Recommended)

Caddy handles TLS certificates automatically via Let's Encrypt / ZeroSSL.

### Install Caddy

```bash
# Debian/Ubuntu
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install caddy

# macOS
brew install caddy
```

### Caddyfile

Create `/etc/caddy/Caddyfile`:

```caddyfile
yourdomain.example.com {
    # Serve frontend static files
    root * /path/to/CMAsstDashboard/frontend/dist
    file_server

    # API requests → FastAPI backend
    handle /api/* {
        reverse_proxy localhost:8000
    }

    # WebSocket
    handle /ws/* {
        reverse_proxy localhost:8000
    }

    # jsreport
    handle /jsreport/* {
        reverse_proxy localhost:5488
    }

    # SPA fallback — serve index.html for client-side routes
    try_files {path} /index.html

    # Security headers
    header {
        X-Content-Type-Options nosniff
        X-Frame-Options DENY
        Referrer-Policy strict-origin-when-cross-origin
        Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    }
}
```

Start Caddy:

```bash
sudo systemctl enable --now caddy
```

Caddy will automatically obtain and renew TLS certificates. No manual certificate management needed.

---

## 3. Option B — nginx + Let's Encrypt (certbot)

### Install nginx and certbot

```bash
# Debian/Ubuntu
sudo apt install -y nginx certbot python3-certbot-nginx
```

### Obtain certificates

```bash
sudo certbot --nginx -d yourdomain.example.com
```

Certbot will modify the nginx config to add TLS. A cron job is installed automatically for renewal.

### nginx config

Create `/etc/nginx/sites-available/cm-dashboard`:

```nginx
server {
    listen 80;
    server_name yourdomain.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.example.com;

    # TLS certificates (managed by certbot)
    ssl_certificate     /etc/letsencrypt/live/yourdomain.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.example.com/privkey.pem;

    # TLS settings
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security headers
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header Referrer-Policy strict-origin-when-cross-origin;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;

    # Frontend static files
    root /path/to/CMAsstDashboard/frontend/dist;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API → FastAPI backend
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # jsreport
    location /jsreport/ {
        proxy_pass http://127.0.0.1:5488/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Uploaded files (photos, PDFs)
    location /data/ {
        alias /path/to/CMAsstDashboard/data/;
        internal;  # Only served via X-Accel-Redirect from the backend
    }
}
```

Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/cm-dashboard /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

---

## 4. Self-Signed Certificates (LAN / Air-Gapped)

For internal networks without internet access (no Let's Encrypt):

```bash
# Generate a self-signed certificate (valid 365 days)
sudo mkdir -p /etc/ssl/cm-dashboard
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/cm-dashboard/server.key \
  -out /etc/ssl/cm-dashboard/server.crt \
  -subj "/CN=cm-dashboard.local"
```

Point the `ssl_certificate` and `ssl_certificate_key` directives (nginx) or use `tls /path/to/server.crt /path/to/server.key` in the Caddyfile to use these certificates.

> **Note:** Browsers will show a security warning for self-signed certs. Staff computers can trust the certificate by importing it into the system certificate store.

---

## 5. systemd Services

### FastAPI backend

Create `/etc/systemd/system/cm-backend.service`:

```ini
[Unit]
Description=CM Assistant Dashboard Backend
After=network.target

[Service]
Type=exec
User=www-data
Group=www-data
WorkingDirectory=/path/to/CMAsstDashboard/backend
Environment="PATH=/path/to/CMAsstDashboard/backend/venv/bin"
ExecStart=/path/to/CMAsstDashboard/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

### jsreport

Create `/etc/systemd/system/cm-jsreport.service`:

```ini
[Unit]
Description=CM Assistant jsreport Server
After=network.target

[Service]
Type=exec
User=www-data
Group=www-data
WorkingDirectory=/path/to/CMAsstDashboard/jsreport
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Enable both:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cm-backend cm-jsreport
```

---

## 6. Checklist

- [ ] Frontend built (`npm run build`)
- [ ] Backend `.env` updated with production `SECRET_KEY` and `CORS_ORIGINS`
- [ ] Reverse proxy configured (Caddy or nginx)
- [ ] TLS certificates obtained (automatic via Caddy/certbot, or self-signed)
- [ ] HTTP → HTTPS redirect in place
- [ ] WebSocket proxy configured for `/ws/`
- [ ] systemd services enabled for backend and jsreport
- [ ] Firewall allows ports 80 and 443 only (backend/jsreport bound to 127.0.0.1)
- [ ] `CORS_ORIGINS` matches your production domain exactly
- [ ] Tested: app loads over HTTPS, API calls work, WebSocket connects
