# LensMath

LensMath là nền tảng cộng đồng trực tuyến kết nối giữa những người đam mê Toán học và Nghệ thuật/Nhiếp ảnh. Dự án kết hợp mô hình hỏi-đáp học thuật (dạng Stack Exchange) và trang tin/blog chia sẻ kiến thức trực quan (dạng Medium) với sự hỗ trợ công thức Toán LaTeX (KaTeX) trực quan.

Tài liệu này hướng dẫn khởi tạo kiến trúc nền tảng và vận hành dự án ở môi trường local.

---

## 1. Kiến trúc Hệ thống & Quyết định Thiết kế

### Tại sao chọn Monorepo (NPM Workspaces)?
Thay vì chia nhỏ dự án thành nhiều repository riêng biệt (frontend/backend/db), cấu trúc **Monorepo** sử dụng **NPM Workspaces** mang lại các lợi ích vượt trội:
1. **Quản lý tập trung (Unified Codebase):** Toàn bộ mã nguồn frontend, backend, và database schema được đặt trong một repo duy nhất. Giúp dễ dàng theo dõi tính nhất quán của code.
2. **Chia sẻ Database Schema (@lensmath/db):** Gói `packages/database` chứa Prisma schema được biên dịch và đóng gói thành một thư viện npm nội bộ. Cả NestJS backend và Next.js frontend (thông qua Server Components/Server Actions) đều có thể import trực tiếp thư viện này để tương tác với DB một cách an toàn về kiểu dữ liệu (type-safe).
3. **Cài đặt & Vận hành đơn giản:** Chỉ cần chạy lệnh `npm install` tại thư mục gốc để liên kết toàn bộ workspace và cài đặt dependencies cho các ứng dụng con.
4. **CI/CD đơn giản:** Dễ dàng cấu hình build/test/deploy từ một Git repository duy nhất (ví dụ: deploy Frontend lên Vercel, Backend lên Railway/Render từ cùng một repo).

### Cấu trúc Thư mục (Directory Structure)
```text
/lensmath (workspace root)
├── apps/
│   ├── frontend/         # Next.js 16 (React 19, Tailwind CSS v4, ESLint, App Router)
│   └── backend/          # NestJS 11 (Express, Config, Prisma, Jest)
├── packages/
│   └── database/         # Thư viện Prisma + Shared DB Client (@lensmath/db)
├── docker-compose.yml    # Cấu hình container chạy PostgreSQL & Redis local
├── .env.example          # Mẫu cấu hình biến môi trường
├── .env                  # Biến môi trường local (được Git ignore)
├── .gitignore            # Cấu hình Git ignore
└── package.json          # Cấu hình NPM Workspaces và các lệnh chạy nhanh
```

---

## 2. Thiết kế Database Schema (Prisma)

Bản thiết kế database chi tiết sử dụng **Prisma ORM** kết nối với **PostgreSQL**, hỗ trợ đầy đủ các thực thể yêu cầu trong tài liệu kỹ thuật:

*   **User:** Quản lý tài khoản (role Admin/Member/Guest), lưu điểm uy tín `creditPoints` phục vụ gamification.
*   **Post:** Quản lý bài viết blog dài, hỗ trợ Markdown + LaTeX, trường `locale` để đáp ứng cấu trúc đa ngôn ngữ sau này.
*   **Category:** Chuyên mục phân loại câu hỏi diễn đàn (ví dụ: Đại số, Giải tích, Hình học).
*   **Question:** Câu hỏi diễn đàn có tags và thuộc về một chuyên mục cụ thể.
*   **Answer:** Câu trả lời cho câu hỏi. Hỗ trợ câu trả lời đúng `isSolved` (được ghim đầu) và luồng thảo luận dạng cây (threaded) qua `parentAnswerId`.
*   **Comment:** Bình luận dưới bài viết hoặc câu trả lời. Hỗ trợ thảo luận phân cấp qua `parentCommentId`.
*   **Vote:** Polymorphic-like relationship lưu lượt upvote/downvote (+1/-1). Sử dụng các ràng buộc unique kép (`userId` + ID của thực thể được vote) để đảm bảo mỗi User chỉ được vote tối đa 1 lần trên mỗi thực thể.
*   **Tag:** Thẻ phân loại nội dung, liên kết quan hệ N-N tự động (implicit) với Post và Question.
*   **Badge & UserBadge:** Huy hiệu đạt được dựa trên các điều kiện quy định. Liên kết N-N qua bảng trung gian `UserBadge` để ghi nhận thời điểm đạt huy hiệu (`awardedAt`).
*   **Report:** Ghi nhận các báo cáo vi phạm trên Post, Question, Answer, Comment để Admin kiểm duyệt.
*   **Notification:** Hệ thống thông báo thời gian thực dạng trong app (bell icon) khi có sự kiện tương tác.

> [!NOTE]
> Database được tối ưu hóa hiệu năng bằng cách đánh index cụ thể trên các trường khóa ngoại và các trường thường dùng để lọc, sắp xếp (ví dụ: `createdAt` sắp xếp giảm dần, `creditPoints` xếp hạng thành viên, trạng thái nội dung...).

---

## 3. Hướng dẫn Cài đặt & Chạy Local

### Điều kiện tiên quyết
*   **Node.js:** Phiên bản `>= 20` (Khuyên dùng v24+).
*   **NPM:** Phiên bản `>= 10` (Hỗ trợ workspaces).
*   **Docker & Docker Compose** (để chạy database PostgreSQL & Redis nhanh chóng).

### Bước 1: Sao chép file cấu hình môi trường
Từ thư mục gốc, tạo file `.env` từ file `.env.example`:
```bash
cp .env.example .env
```
File `.env` mặc định đã được cấu hình sẵn các thông số để kết nối tới database PostgreSQL và Redis chạy trên Docker local.

### Bước 2: Khởi động Database & Cache (Docker)
Khởi động container chứa PostgreSQL và Redis ở chế độ background:
```bash
docker compose up -d
```

### Bước 3: Cài đặt Dependencies
Chạy lệnh install tại thư mục gốc để NPM tự động cài đặt và liên kết các workspaces:
```bash
npm install
```

### Bước 4: Tạo cơ sở dữ liệu và generate Client
Biên dịch schema Prisma và chạy migration đầu tiên để khởi tạo bảng trên PostgreSQL local:
```bash
# Tạo các bảng trên DB thông qua Prisma migration (dev mode)
npm run db:migrate

# Build đóng gói gói @lensmath/db
npm run build --workspace=packages/database
```

### Bước 5: Chạy các server ở chế độ Development

Bạn có thể chạy riêng biệt các service hoặc chạy đồng thời:

*   **Chạy NestJS Backend:**
    ```bash
    npm run dev:backend
    ```
    Backend sẽ chạy tại: [http://localhost:4000/api](http://localhost:4000/api)

*   **Chạy Next.js Frontend:**
    ```bash
    npm run dev:frontend
    ```
    Frontend sẽ chạy tại: [http://localhost:3000](http://localhost:3000)

---

## 4. Endpoints Health-check & Kiểm tra kết nối

Khi chạy backend dev server (`npm run dev:backend`), bạn có thể gọi các endpoint sau để kiểm tra:

1.  **Endpoint chào mừng (Greeting API):**
    *   **URL:** `GET http://localhost:4000/api`
    *   **Phản hồi:** `"Welcome to LensMath API!"`
2.  **Endpoint kiểm tra sức khỏe (Health Check API):**
    *   **URL:** `GET http://localhost:4000/api/health`
    *   **Mô tả:** Endpoint này tự động thực thi một câu lệnh query kiểm tra kết nối (`SELECT 1`) tới PostgreSQL thông qua Prisma.
    *   **Phản hồi thành công (200 OK):**
        ```json
        {
          "status": "OK",
          "database": "CONNECTED",
          "timestamp": "2026-07-28T09:35:00.000Z"
        }
        ```

---

## 5. Chạy Kiểm thử (Testing)

Dự án đã cấu hình sẵn bộ kiểm thử đơn vị (Unit Tests) và kiểm thử tích hợp đầu cuối (E2E Tests) cho NestJS backend:

*   **Chạy Unit Tests:**
    ```bash
    npm run test --workspace=apps/backend
    ```
*   **Chạy toàn bộ Unit Tests & E2E Tests:**
    ```bash
    npm run test:all
    ```

---

## 6. Các lệnh hữu ích khác

*   **Mở giao diện trực quan Prisma Studio (Quản lý dữ liệu DB bằng UI):**
    ```bash
    npm run db:studio
    ```
    Sau đó truy cập: [http://localhost:5555](http://localhost:5555)

*   **Build code production cho toàn bộ ứng dụng:**
    ```bash
    # Build Backend
    npm run build:backend
    
    # Build Frontend
    npm run build:frontend
    ```

---

## 7. Hướng dẫn Chia sẻ Bản dùng thử Nội bộ cho Team (Không public lên Internet)

Khi cần mời các thành viên **non-dev** (Tester, PM, Designer, v.v.) vào trải nghiệm và dùng thử trực tiếp web app mà **không đưa mã nguồn hoặc dữ liệu lên Internet công cộng**, bạn có 3 giải pháp an toàn sau:

### Cách 1: Chia sẻ qua mạng LAN / WiFi Nội bộ (Đơn giản nhất - Cùng văn phòng / Cùng nhà)

Nếu máy bạn và máy các bạn non-dev cùng kết nối chung một mạng WiFi hoặc mạng dây LAN:

1. **Lấy địa chỉ IP nội bộ của máy bạn:**
   * **Linux / macOS:** Mở terminal chạy `ip a` hoặc `ifconfig` (tìm địa chỉ `192.168.x.x` hoặc `10.x.x.x`).
   * **Windows:** Mở Command Prompt chạy `ipconfig` (tìm trường *IPv4 Address*).
   *(Ví dụ IP máy bạn là `192.168.1.50`)*

2. **Cấu hình file `.env` ở thư mục gốc:**
   ```env
   # Chỉ định Frontend gọi API qua IP LAN của máy bạn
   NEXT_PUBLIC_API_URL=http://192.168.1.50:4000/api
   FRONTEND_URL=http://192.168.1.50:3000
   ```

3. **Chạy server với cờ lắng nghe toàn bộ giao diện mạng (`-H 0.0.0.0`):**
   * **Terminal 1 (Backend):**
     ```bash
     npm run dev:backend
     ```
   * **Terminal 2 (Frontend):**
     ```bash
     npm run dev --workspace=apps/frontend -- -H 0.0.0.0
     ```

4. **Gửi link cho team:**
   Các thành viên trong cùng mạng WiFi chỉ cần mở trình duyệt và truy cập:
   👉 **`http://192.168.1.50:3000`**

---

### Cách 2: Chia sẻ qua Mạng riêng ảo Mesh VPN (Tailscale) - Khuyên dùng khi làm việc từ xa (WFH)

Nếu các thành viên trong team làm việc từ xa hoặc ở các mạng WiFi khác nhau, nhưng vẫn **tuyệt đối không muốn mở port ra Internet công cộng**:

1. Cài đặt **[Tailscale](https://tailscale.com/)** (Miễn phí, cài đặt 1 click trên Windows / Mac / Linux / iOS / Android).
2. Tạo 1 Tailnet chung cho team và mời các thành viên tham gia.
3. Mỗi thiết bị sẽ nhận được một địa chỉ IP riêng nội bộ (ví dụ: `100.80.90.100`).
4. Cấu hình `.env`:
   ```env
   NEXT_PUBLIC_API_URL=http://100.80.90.100:4000/api
   FRONTEND_URL=http://100.80.90.100:3000
   ```
5. Chạy dev server với `-H 0.0.0.0` và gửi link `http://100.80.90.100:3000` cho đồng nghiệp đã kết nối Tailscale. Mọi dữ liệu được mã hóa đầu-cuối qua giao thức WireGuard riêng tư.

---

### Cách 3: Chạy trọn gói Full-stack qua Docker trên 1 máy Server nội bộ (On-Premise)

Nếu công ty bạn có 1 máy tính để bàn hoặc server nội bộ trong văn phòng:

1. Clone source code lên máy đó.
2. Tạo file `.env` tương ứng.
3. Chạy 1 lệnh duy nhất với Docker Compose Production:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. Toàn bộ PostgreSQL, Redis, NestJS Backend và Next.js Frontend sẽ tự động khởi động dưới dạng container. Bất kỳ ai trong mạng văn phòng chỉ cần truy cập vào IP của máy server đó (cổng `3000`).

---

## 8. Hướng dẫn Triển khai (Deployment Guide)

LensMath được thiết kế linh hoạt, hỗ trợ 2 mô hình triển khai phổ biến:

---

### Lựa chọn 1: Triển khai Full-stack bằng Docker Compose (VPS / Server riêng / Cloud VM)

Phù hợp khi bạn thuê VPS (Ubuntu 22.04 / 24.04 trên DigitalOcean, Hetzner, AWS EC2, Linode, v.v.):

#### 1. Cài đặt Docker & Docker Compose trên VPS
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

#### 2. Clone dự án và cấu hình biến môi trường
```bash
git clone <URL_REPO_CUA_BAN> /opt/lensmath
cd /opt/lensmath

# Copy file cấu hình môi trường production
cp .env.example .env
nano .env
```
*Điền các thông tin production:*
* `POSTGRES_PASSWORD`: Mật khẩu mạnh cho database
* `JWT_SECRET` & `JWT_REFRESH_SECRET`: Chuỗi bảo mật ngẫu nhiên
* `FRONTEND_URL`: `https://lensmath.yourdomain.com`
* `NEXT_PUBLIC_API_URL`: `https://api.lensmath.yourdomain.com/api` (hoặc `https://lensmath.yourdomain.com/api` nếu dùng Nginx reverse proxy)

#### 3. Khởi động hệ thống
```bash
# Build và chạy toàn bộ dịch vụ ở chế độ background
docker compose -f docker-compose.prod.yml up -d --build

# Chạy migration DB lần đầu tiên
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy --schema=packages/database/prisma/schema.prisma
```

#### 4. Cấu hình Nginx Reverse Proxy & Chứng chỉ SSL HTTPS (Tùy chọn)
Cài đặt Nginx và Certbot để trỏ tên miền và cấp chứng chỉ HTTPS miễn phí:
```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
```

---

### Lựa chọn 2: Triển khai Managed Cloud (Vercel + Render / Railway + Managed Database)

Phù hợp cho kiến trúc Serverless / PaaS hiện đại, chi phí thấp và tự động scale:

#### 1. Database (PostgreSQL & Redis)
* Sử dụng **Neon.tech**, **Supabase**, hoặc **Railway PostgreSQL**.
* Lấy chuỗi kết nối dạng: `postgresql://user:password@host:5432/lensmath?sslmode=require`.

#### 2. Backend (NestJS) -> Triển khai lên Render / Railway / Fly.io
* **Root Directory:** `apps/backend` (hoặc root monorepo).
* **Build Command:** `npm run db:generate && npm run build --workspace=packages/database && npm run build --workspace=apps/backend`
* **Start Command:** `npm run start:prod --workspace=apps/backend`
* **Cấu hình Environment Variables:**
  * `DATABASE_URL`: URL PostgreSQL từ bước 1.
  * `JWT_SECRET`, `JWT_REFRESH_SECRET`: Khóa bí mật.
  * `FRONTEND_URL`: URL Vercel của Frontend (ví dụ `https://lensmath.vercel.app`).
  * `CLOUDINARY_URL` / `RESEND_API_KEY`: Khóa dịch vụ media/email nếu có.

#### 3. Frontend (Next.js) -> Triển khai lên Vercel
* Nhập Repository từ GitHub vào [Vercel](https://vercel.com).
* **Framework Preset:** `Next.js`.
* **Root Directory:** `./` (hoặc `apps/frontend`).
* **Build Command:** `npm run build --workspace=packages/database && npm run build --workspace=apps/frontend`
* **Environment Variables:**
  * `NEXT_PUBLIC_API_URL`: `https://your-backend-service.onrender.com/api`

