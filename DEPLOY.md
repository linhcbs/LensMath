# 🚀 Hướng dẫn Deploy LensMath — Toàn tập

> **Stack**: NestJS (backend) · Next.js 16 (frontend) · PostgreSQL · Redis · Nginx · Docker Compose
> **Mục tiêu**: Từ máy local → server chạy được trên internet, có/không có tên miền

---

## 📋 Mục lục

1. [Chọn VPS / Server](#1-chọn-vps--server)
2. [Phương án tên miền](#2-phương-án-tên-miền)
3. [Chuẩn bị VPS](#3-chuẩn-bị-vps)
4. [Cấu hình `.env` Production](#4-cấu-hình-env-production)
5. [Deploy: Không có tên miền (HTTP qua IP)](#5-deploy-không-có-tên-miền-http-qua-ip)
6. [Deploy: Có tên miền + HTTPS](#6-deploy-có-tên-miền--https-lets-encrypt)
7. [Cấu hình các dịch vụ ngoài](#7-cấu-hình-các-dịch-vụ-ngoài)
8. [Checklist sau deploy](#8-checklist-sau-deploy)
9. [Xử lý lỗi thường gặp](#9-xử-lý-lỗi-thường-gặp)

---

## 1. Chọn VPS / Server

### Yêu cầu tối thiểu

| Tài nguyên | Tối thiểu | Khuyến nghị |
|---|---|---|
| CPU | 1 vCPU | 2 vCPU |
| RAM | 2 GB | 4 GB |
| Disk | 20 GB SSD | 40 GB SSD |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |

> **Lý do**: PostgreSQL + Redis + NestJS + Next.js build cần ~1.5 GB RAM lúc khởi động. RAM dưới 2 GB sẽ OOM kill.

### Nhà cung cấp VPS phổ biến

| Provider | Giá/tháng | Ghi chú |
|---|---|---|
| [Vultr](https://vultr.com) | $6 (1 vCPU, 1 GB) | Data center Singapore, nhanh từ VN |
| [DigitalOcean](https://digitalocean.com) | $12 (2 vCPU, 2 GB) | Dễ dùng, $200 credit cho tài khoản mới |
| [Hetzner](https://hetzner.com) | €4.5 (2 vCPU, 4 GB) | Rẻ nhất nhưng server EU, ping cao hơn |
| [Linode/Akamai](https://linode.com) | $12 (2 vCPU, 4 GB) | Ổn định, data center Singapore |
| **Vietnix** | ~100k–200k/tháng | Ping thấp từ VN, hỗ trợ tiếng Việt |
| **BizFly Cloud** | ~150k–300k/tháng | Viettel, SLA tốt |

> 💡 **Gợi ý**: Vultr $6/tháng (1 vCPU, 1 GB RAM) đủ dùng cho portfolio. Nếu muốn ping thấp từ Việt Nam, chọn Vietnix hoặc BizFly.

---

## 2. Phương án tên miền

### 2.1 Mua tên miền trả phí

#### Các nhà đăng ký uy tín

| Provider | Giá `.com`/năm | Ghi chú |
|---|---|---|
| [Cloudflare Registrar](https://cloudflare.com/products/registrar/) | ~$9.15 | Giá gốc, không markup, DNS + proxy miễn phí |
| [Namecheap](https://namecheap.com) | ~$9–11 | Giao diện đơn giản, phổ biến |
| [TEN.vn](https://ten.vn) | 250k–350k/năm | Việt Nam, hỗ trợ tiếng Việt |
| [Inet.vn](https://inet.vn) | 250k–350k/năm | Việt Nam, hỗ trợ tiếng Việt |

#### Cách mua tên miền (ví dụ Cloudflare — khuyến nghị)

```
1. Vào https://cloudflare.com → Đăng ký tài khoản miễn phí
2. Registrar → Search → Tìm "lensmath.com" hoặc "lensmath.io"
3. Thêm vào giỏ → Thanh toán (Visa/Mastercard/PayPal)
4. Tên miền active sau 5–15 phút
5. DNS quản lý ngay trong Cloudflare Dashboard
```

> 💡 Mua tại **Cloudflare** vì: DNS miễn phí, proxy/CDN miễn phí (che IP server, DDoS protection), SSL tự động — không cần cấu hình phức tạp.

#### Kết nối tên miền với VPS

Vào DNS Settings, thêm **A record**:

```
Type: A    | Name: @   | Value: <IP VPS>  | TTL: Auto
Type: A    | Name: www | Value: <IP VPS>  | TTL: Auto
```

> Chờ 5–30 phút để DNS propagate. Kiểm tra: `nslookup lensmath.com`

---

### 2.2 Lấy tên miền miễn phí

#### ✅ DuckDNS — Khuyến nghị nhất cho dev/staging

```
1. Vào https://www.duckdns.org
2. Đăng nhập bằng Google hoặc GitHub
3. Tạo subdomain: lensmath (→ lensmath.duckdns.org)
4. Nhập IP VPS → Save
5. DNS active ngay lập tức, hoàn toàn miễn phí
6. Hỗ trợ Let's Encrypt → có thể cài HTTPS
```

#### Ngrok — expose localhost, không cần VPS

```bash
# Cài ngrok
curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc \
  | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc
echo "deb https://ngrok-agent.s3.amazonaws.com buster main" \
  | sudo tee /etc/apt/sources.list.d/ngrok.list
sudo apt update && sudo apt install ngrok

# Đăng ký lấy token tại https://ngrok.com (miễn phí)
ngrok config add-authtoken <YOUR_TOKEN>

# Expose port 80
ngrok http 80
# → Tạo URL: https://abc123.ngrok-free.app
```

> ⚠️ URL thay đổi mỗi lần restart. Dùng để demo nhanh, không dùng cho production.

#### js.org — dành cho developer

```
1. Vào https://js.org
2. Làm Pull Request trên repo GitHub của họ
3. Nhận subdomain: lensmath.js.org
4. Yêu cầu: project phải có GitHub Pages đang hoạt động
```

---

### 2.3 Không có tên miền (dùng IP thuần)

Truy cập trực tiếp `http://<IP_SERVER>`:
- Không cần cấu hình DNS
- **Không thể dùng Let's Encrypt** (cần domain)
- Vẫn hoạt động đầy đủ, chỉ thiếu HTTPS

→ Xem [Phần 5](#5-deploy-không-có-tên-miền-http-qua-ip)

---

## 3. Chuẩn bị VPS

### 3.1 Kết nối SSH

```bash
ssh root@<IP_SERVER>
# Hoặc với SSH key:
ssh -i ~/.ssh/id_rsa root@<IP_SERVER>
```

### 3.2 Cập nhật hệ thống

```bash
apt update && apt upgrade -y
apt install -y curl git ufw htop
```

### 3.3 Cấu hình Firewall

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
ufw status
```

### 3.4 Cài Docker và Docker Compose

```bash
# Cài Docker (script chính thức)
curl -fsSL https://get.docker.com | sh

# Kiểm tra
docker --version
docker compose version

# Chạy Docker không cần sudo
usermod -aG docker $USER
newgrp docker
```

### 3.5 Clone repository

```bash
cd /opt
git clone https://github.com/<username>/LensMath.git lensmath
cd lensmath
```

> 💡 Nếu repo **private**, dùng Personal Access Token:
> ```bash
> git clone https://<TOKEN>@github.com/<username>/LensMath.git lensmath
> ```

---

## 4. Cấu hình `.env` Production

```bash
cd /opt/lensmath
cp .env.example .env
nano .env
```

### Nội dung `.env` production

```bash
# ==========================================
# LensMath Production Environment
# ==========================================
NODE_ENV=production

# --- URLs (thay domain hoặc IP thực tế) ---
# Nếu CÓ domain:
FRONTEND_URL=https://lensmath.com
NEXT_PUBLIC_API_URL=https://lensmath.com/api
BACKEND_URL=https://lensmath.com

# Nếu KHÔNG có domain:
# FRONTEND_URL=http://123.456.789.0
# NEXT_PUBLIC_API_URL=http://123.456.789.0/api
# BACKEND_URL=http://123.456.789.0

# --- Database ---
POSTGRES_USER=lensmath_user
POSTGRES_PASSWORD=<RANDOM_32_CHARS>
POSTGRES_DB=lensmath_prod
DATABASE_URL=postgresql://lensmath_user:<PASSWORD>@postgres:5432/lensmath_prod?schema=public

# --- Redis ---
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=<RANDOM_24_CHARS>
REDIS_URL=redis://:<REDIS_PASSWORD>@redis:6379

# --- JWT (PHẢI đổi khỏi giá trị mặc định) ---
JWT_SECRET=<openssl rand -base64 64>
JWT_EXPIRATION=15m
JWT_REFRESH_SECRET=<openssl rand -base64 64>
JWT_REFRESH_EXPIRATION=7d

# --- Cloudinary ---
CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_api_key>
CLOUDINARY_API_SECRET=<your_api_secret>

# --- Google OAuth ---
GOOGLE_CLIENT_ID=<your_google_client_id>
GOOGLE_CLIENT_SECRET=<your_google_client_secret>

# --- SMTP Gmail ---
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=<your_gmail>@gmail.com
SMTP_PASSWORD=<gmail_app_password_16_chars>
```

### Tạo secret ngẫu nhiên

```bash
openssl rand -base64 64   # → JWT_SECRET
openssl rand -base64 64   # → JWT_REFRESH_SECRET
openssl rand -hex 24      # → POSTGRES_PASSWORD
openssl rand -hex 24      # → REDIS_PASSWORD
```

---

## 5. Deploy: Không có tên miền (HTTP qua IP)

> Phù hợp cho: dev/staging, demo nhanh, chưa mua domain

### Bước 1: Tạo thư mục certs (bắt buộc dù không có cert)

```bash
mkdir -p /opt/lensmath/nginx/certs
```

> `docker-compose.prod.yml` mount `./nginx/certs:/etc/nginx/certs:ro` — thư mục phải tồn tại.

### Bước 2: Đảm bảo `nginx.conf` không có SSL block

File `nginx/nginx.conf` hiện tại chỉ có HTTP server (port 80) — **không cần chỉnh gì**.

### Bước 3: Build và start

```bash
cd /opt/lensmath
docker compose -f docker-compose.prod.yml up -d --build

# Theo dõi logs (Ctrl+C để thoát)
docker compose -f docker-compose.prod.yml logs -f
```

> ⏱️ Lần đầu build mất 5–15 phút.

### Bước 4: Chạy database migration

```bash
# Chờ backend healthy (~30 giây)
docker compose -f docker-compose.prod.yml ps

docker compose -f docker-compose.prod.yml exec backend \
  npx prisma migrate deploy \
  --schema=packages/database/prisma/schema.prisma
```

### Bước 5: Kiểm tra

```bash
curl http://<IP_SERVER>/api/health
# → {"status":"ok"}
```

---

## 6. Deploy: Có tên miền + HTTPS (Let's Encrypt)

### Bước 1: Xác nhận DNS đã trỏ đúng

```bash
nslookup lensmath.com
# Phải trả về IP VPS của bạn
```

### Bước 2: Cài Certbot và lấy certificate

```bash
apt install -y certbot

# Tạm dừng Docker để Certbot dùng port 80
docker compose -f /opt/lensmath/docker-compose.prod.yml down 2>/dev/null || true

# Lấy certificate
certbot certonly --standalone \
  -d lensmath.com \
  -d www.lensmath.com \
  --email your@email.com \
  --agree-tos \
  --non-interactive
```

### Bước 3: Copy certificate vào `nginx/certs`

```bash
mkdir -p /opt/lensmath/nginx/certs

cp /etc/letsencrypt/live/lensmath.com/fullchain.pem /opt/lensmath/nginx/certs/
cp /etc/letsencrypt/live/lensmath.com/privkey.pem   /opt/lensmath/nginx/certs/
chmod 600 /opt/lensmath/nginx/certs/privkey.pem
```

### Bước 4: Cập nhật `nginx/nginx.conf` để bật HTTPS

Thay toàn bộ nội dung file `nginx/nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    sendfile on; tcp_nopush on; tcp_nodelay on;
    keepalive_timeout 65;
    client_max_body_size 20M;

    gzip on; gzip_vary on; gzip_proxied any; gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript image/svg+xml;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    upstream frontend_upstream { server frontend:3000; keepalive 32; }
    upstream backend_upstream  { server backend:4000;  keepalive 32; }

    # HTTP → HTTPS redirect
    server {
        listen 80;
        server_name lensmath.com www.lensmath.com;
        return 301 https://$host$request_uri;
    }

    # HTTPS server
    server {
        listen 443 ssl http2;
        server_name lensmath.com www.lensmath.com;

        ssl_certificate     /etc/nginx/certs/fullchain.pem;
        ssl_certificate_key /etc/nginx/certs/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;
        ssl_session_cache   shared:SSL:10m;

        location /api/ {
            proxy_pass http://backend_upstream;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_read_timeout 60s;
        }

        location / {
            proxy_pass http://frontend_upstream;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        location /_next/static/ {
            proxy_pass http://frontend_upstream;
            expires 365d;
            access_log off;
            add_header Cache-Control "public, max-age=31536000, immutable";
        }
    }
}
```

> **Nhớ thay** `lensmath.com` bằng domain thực tế của bạn.

### Bước 5: Start Docker Compose

```bash
cd /opt/lensmath
docker compose -f docker-compose.prod.yml up -d --build
```

### Bước 6: Chạy migration

```bash
docker compose -f docker-compose.prod.yml exec backend \
  npx prisma migrate deploy \
  --schema=packages/database/prisma/schema.prisma
```

### Bước 7: Setup tự động gia hạn certificate

Let's Encrypt cert hết hạn sau **90 ngày** — cần auto-renew:

```bash
cat > /opt/lensmath/renew-cert.sh << 'EOF'
#!/bin/bash
set -e
LOG="/var/log/lensmath-certbot.log"
echo "[$(date)] Starting renewal..." >> $LOG

docker compose -f /opt/lensmath/docker-compose.prod.yml stop nginx

certbot renew --non-interactive >> $LOG 2>&1

cp /etc/letsencrypt/live/lensmath.com/fullchain.pem /opt/lensmath/nginx/certs/
cp /etc/letsencrypt/live/lensmath.com/privkey.pem   /opt/lensmath/nginx/certs/
chmod 600 /opt/lensmath/nginx/certs/privkey.pem

docker compose -f /opt/lensmath/docker-compose.prod.yml start nginx
echo "[$(date)] Done" >> $LOG
EOF

chmod +x /opt/lensmath/renew-cert.sh

# Chạy 2 lần/tháng lúc 3:00 sáng
(crontab -l 2>/dev/null; echo "0 3 1,15 * * /opt/lensmath/renew-cert.sh") | crontab -
```

---

## 7. Cấu hình các dịch vụ ngoài

### 7.1 Cloudinary (lưu trữ ảnh)

```
1. Đăng ký miễn phí tại https://cloudinary.com
2. Dashboard → Copy: Cloud Name, API Key, API Secret
3. Điền vào .env:
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
```

> Free plan: 25 GB storage, 25 GB bandwidth/tháng.

### 7.2 Google OAuth

```
1. Vào https://console.cloud.google.com
2. Tạo project → APIs & Services → OAuth consent screen (External)
3. Credentials → Create OAuth 2.0 Client ID
   - Application type: Web application
   - Authorized redirect URIs:
       https://lensmath.com/api/auth/google/callback
       http://localhost:4000/api/auth/google/callback
4. Copy Client ID và Client Secret → điền vào .env
```

### 7.3 Gmail SMTP (App Password)

```
⚠️ KHÔNG dùng mật khẩu Gmail thông thường!

1. https://myaccount.google.com → Security
2. Bật 2-Step Verification (bắt buộc)
3. App passwords → chọn Mail + Other ("LensMath Server")
4. Google tạo mật khẩu 16 ký tự → copy ngay
5. .env:
   SMTP_EMAIL=yourgmail@gmail.com
   SMTP_PASSWORD=abcdefghijklmnop  (16 ký tự)
```

---

## 8. Checklist sau deploy

```bash
# Tất cả containers phải UP
docker compose -f docker-compose.prod.yml ps

# Logs không có lỗi
docker compose -f docker-compose.prod.yml logs backend --tail=50
docker compose -f docker-compose.prod.yml logs nginx --tail=20

# API health
curl -s https://lensmath.com/api/health

# HTTPS redirect
curl -I http://lensmath.com
# → 301 Moved Permanently

# SSL còn hạn
echo | openssl s_client -connect lensmath.com:443 2>/dev/null \
  | openssl x509 -noout -dates
```

**Kiểm tra thủ công trên trình duyệt:**
- [ ] Trang chủ load đúng
- [ ] Đăng ký → nhận email xác nhận
- [ ] Đăng nhập Google OAuth
- [ ] Upload ảnh (Cloudinary)
- [ ] Tạo bài viết với LaTeX
- [ ] Khóa xanh HTTPS
- [ ] CSP header: `curl -I https://lensmath.com | grep content-security`

---

## 9. Xử lý lỗi thường gặp

### ❌ Backend crash: `JWT_SECRET contains default value`
```bash
# Đổi JWT_SECRET và JWT_REFRESH_SECRET trong .env
openssl rand -base64 64
docker compose -f docker-compose.prod.yml restart backend
```

### ❌ `Cannot connect to the Docker daemon`
```bash
systemctl start docker && systemctl enable docker
```

### ❌ Frontend build thất bại / API_URL sai
```bash
# NEXT_PUBLIC_API_URL là build-time variable — sửa .env rồi rebuild:
docker compose -f docker-compose.prod.yml up -d --build frontend
```

### ❌ Nginx lỗi: `cannot load certificate`
```bash
ls -la /opt/lensmath/nginx/certs/
# Không có cert → dùng nginx.conf HTTP-only (bỏ ssl block)
# Hoặc chạy lại certbot
```

### ❌ Email không gửi được
```bash
docker compose -f docker-compose.prod.yml logs backend | grep EmailService
# Phổ biến: SMTP_PASSWORD chưa phải App Password 16 ký tự
```

### ❌ Google OAuth: `redirect_uri_mismatch`
```
Google Cloud Console → Credentials → OAuth Client
→ Authorized redirect URIs → Thêm: https://lensmath.com/api/auth/google/callback
```

### ❌ Port 80/443 bị từ chối
```bash
ufw allow 80/tcp && ufw allow 443/tcp && ufw reload
```

### Update code sau khi deploy
```bash
cd /opt/lensmath
git pull origin main
docker compose -f docker-compose.prod.yml up -d --build

# Nếu có migration mới:
docker compose -f docker-compose.prod.yml exec backend \
  npx prisma migrate deploy \
  --schema=packages/database/prisma/schema.prisma
```

---

## 📊 Tóm tắt: Chọn phương án nào?

| Tình huống | Phương án | Chi phí |
|---|---|---|
| Test trên máy local | `docker compose up` | Miễn phí |
| Demo ngắn hạn | **Ngrok** | Miễn phí |
| Staging dài hạn, không cần domain đẹp | **DuckDNS** + Let's Encrypt | Miễn phí |
| Production, domain chuyên nghiệp | **Cloudflare Registrar** + Let's Encrypt | ~$9/năm |
| Production, ping thấp từ VN | **Vietnix/BizFly** + **Inet.vn** | ~150–350k/tháng |
