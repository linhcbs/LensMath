# LensMath

LensMath is an online community platform that connects people passionate
about Mathematics and Art/Photography. The project combines an academic
Q&A model (similar to Stack Exchange) with a visual knowledge-sharing
news/blog platform (similar to Medium), featuring intuitive support for
mathematical formulas through LaTeX (KaTeX).

This document provides instructions for setting up the platform
architecture and running the project in a local environment.

------------------------------------------------------------------------

## 1. System Architecture & Design Decisions

### Why Choose a Monorepo (NPM Workspaces)?

Instead of splitting the project into multiple separate repositories
(frontend/backend/database), a **Monorepo** using **NPM Workspaces**
offers several key benefits:

1.  **Unified Codebase:** The frontend, backend, and database schema
    source code are all stored in a single repository, making it easier
    to maintain code consistency.
2.  **Shared Database Schema (@lensmath/db):** The `packages/database`
    package contains the Prisma schema, compiled and packaged as an
    internal npm library. Both the NestJS backend and Next.js frontend
    (through Server Components/Server Actions) can directly import this
    library to interact with the database in a type-safe manner.
3.  **Simplified Installation & Operation:** Run `npm install` from the
    root directory to link all workspaces and install dependencies for
    the individual applications.
4.  **Simplified CI/CD:** Build, test, and deployment workflows can be
    easily configured from a single Git repository (for example,
    deploying the frontend to Vercel and the backend to Railway/Render
    from the same repository).

### Directory Structure

``` text
/lensmath (workspace root)
├── apps/
│   ├── frontend/         # Next.js 16 (React 19, Tailwind CSS v4, ESLint, App Router)
│   └── backend/          # NestJS 11 (Express, Config, Prisma, Jest)
├── packages/
│   └── database/         # Prisma library + Shared DB Client (@lensmath/db)
├── docker-compose.yml    # Configuration for running PostgreSQL & Redis containers locally
├── .env.example          # Environment variable configuration template
├── .env                  # Local environment variables (ignored by Git)
├── .gitignore            # Git ignore configuration
└── package.json          # NPM Workspaces configuration and shortcut commands
```

------------------------------------------------------------------------

## 2. Database Schema Design (Prisma)

The detailed database design uses **Prisma ORM** with **PostgreSQL**,
and fully supports the entities required by the technical documentation:

-   **User:** Manages accounts (Admin/Member/Guest roles) and stores
    `creditPoints` reputation points for gamification.
-   **Post:** Manages long-form blog posts, supports Markdown + LaTeX,
    and includes a `locale` field to accommodate a multilingual
    structure in the future.
-   **Category:** Categories for classifying forum questions (e.g.,
    Algebra, Calculus, Geometry).
-   **Question:** Forum questions with tags, each belonging to a
    specific category.
-   **Answer:** Answers to questions. Supports accepted answers through
    `isSolved` (pinned to the top) and threaded discussions through
    `parentAnswerId`.
-   **Comment:** Comments under posts or answers. Supports hierarchical
    discussions through `parentCommentId`.
-   **Vote:** A polymorphic-like relationship that stores
    upvotes/downvotes (+1/-1). Uses composite unique constraints
    (`userId` + the ID of the voted entity) to ensure that each user can
    vote only once per entity.
-   **Tag:** Content classification tags, with automatically created
    implicit many-to-many (N-N) relationships to Post and Question.
-   **Badge & UserBadge:** Badges awarded based on defined criteria. A
    many-to-many relationship through the `UserBadge` join table records
    when each badge was earned (`awardedAt`).
-   **Report:** Records reports of violations involving Posts,
    Questions, Answers, and Comments for Admin moderation.
-   **Notification:** An in-app real-time notification system (bell
    icon) for interaction events.

> \[!NOTE\] Database performance is optimized by adding specific indexes
> to foreign-key fields and fields commonly used for filtering and
> sorting (e.g., `createdAt` for descending chronological order,
> `creditPoints` for member rankings, content status, etc.).

------------------------------------------------------------------------

## 3. Local Setup & Run Instructions

### Prerequisites

-   **Node.js:** Version `>= 20` (v24+ recommended).
-   **NPM:** Version `>= 10` (supports workspaces).
-   **Docker & Docker Compose** (for quickly running PostgreSQL & Redis
    databases).

### Step 1: Copy the Environment Configuration File

From the root directory, create an `.env` file from `.env.example`:

``` bash
cp .env.example .env
```

The default `.env` file is already configured with the settings required
to connect to PostgreSQL and Redis running in local Docker containers.

### Step 2: Start the Database & Cache (Docker)

Start the containers running PostgreSQL and Redis in detached mode:

``` bash
docker compose up -d
```

### Step 3: Install Dependencies

Run the install command from the root directory so that NPM
automatically installs and links the workspaces:

``` bash
npm install
```

### Step 4: Create the Database and Generate the Client

Compile the Prisma schema and run the initial migration to create the
tables in the local PostgreSQL database:

``` bash
# Create database tables through Prisma migration (dev mode)
npm run db:migrate

# Build and package the @lensmath/db package
npm run build --workspace=packages/database
```

### Step 5: Run the Servers in Development Mode

You can run each service separately or run them simultaneously:

-   **Run the NestJS Backend:**

    ``` bash
    npm run dev:backend
    ```

    The backend will be available at: <http://localhost:4000/api>

-   **Run the Next.js Frontend:**

    ``` bash
    npm run dev:frontend
    ```

    The frontend will be available at: <http://localhost:3000>

------------------------------------------------------------------------

## 4. Health-check Endpoints & Connection Verification

When the backend development server is running (`npm run dev:backend`),
you can call the following endpoints to verify the setup:

1.  **Greeting API:**
    -   **URL:** `GET http://localhost:4000/api`
    -   **Response:** `"Welcome to LensMath API!"`
2.  **Health Check API:**
    -   **URL:** `GET http://localhost:4000/api/health`

    -   **Description:** This endpoint automatically executes a
        connection-check query (`SELECT 1`) against PostgreSQL through
        Prisma.

    -   **Successful Response (200 OK):**

        ``` json
        {
          "status": "OK",
          "database": "CONNECTED",
          "timestamp": "2026-07-28T09:35:00.000Z"
        }
        ```

------------------------------------------------------------------------

## 5. Running Tests

The project is preconfigured with unit tests and end-to-end (E2E)
integration tests for the NestJS backend:

-   **Run Unit Tests:**

    ``` bash
    npm run test --workspace=apps/backend
    ```

-   **Run All Unit Tests & E2E Tests:**

    ``` bash
    npm run test:all
    ```

------------------------------------------------------------------------

## 6. Other Useful Commands

-   **Open the Prisma Studio visual interface (manage database data
    through a UI):**

    ``` bash
    npm run db:studio
    ```

    Then visit: <http://localhost:5555>

-   **Build the entire application for production:**

    ``` bash
    # Build Backend
    npm run build:backend

    # Build Frontend
    npm run build:frontend
    ```

------------------------------------------------------------------------

## 7. Sharing an Internal Preview with the Team (Without Making It Public on the Internet)

When you need to invite **non-developer team members** (testers, PMs,
designers, etc.) to directly explore and test the web app, while
**keeping the source code and data off the public Internet**, there are
three secure options:

### Option 1: Share over a Local Area Network (LAN) / Internal Wi-Fi (Simplest --- Same Office / Same Home)

If your computer and the non-developers' computers are connected to the
same Wi-Fi or wired LAN:

1.  **Find your computer's local IP address:**

    -   **Linux / macOS:** Open a terminal and run `ip a` or `ifconfig`
        (look for an address such as `192.168.x.x` or `10.x.x.x`).
    -   **Windows:** Open Command Prompt and run `ipconfig` (look for
        the *IPv4 Address* field). *(Example: your computer's IP address
        is `192.168.1.50`.)*

2.  **Configure the `.env` file in the root directory:**

    ``` env
    # Set the frontend to call the API through your computer's LAN IP
    NEXT_PUBLIC_API_URL=http://192.168.1.50:4000/api
    FRONTEND_URL=http://192.168.1.50:3000
    ```

3.  **Run the servers with the flag that listens on all network
    interfaces (`-H 0.0.0.0`):**

    -   **Terminal 1 (Backend):**

        ``` bash
        npm run dev:backend
        ```

    -   **Terminal 2 (Frontend):**

        ``` bash
        npm run dev --workspace=apps/frontend -- -H 0.0.0.0
        ```

4.  **Send the link to the team:**

    Team members on the same Wi-Fi network can simply open a browser and
    visit:

    👉 **`http://192.168.1.50:3000`**

------------------------------------------------------------------------

### Option 2: Share through a Mesh Virtual Private Network (Tailscale) --- Recommended for Remote Work (WFH)

If team members work remotely or use different Wi-Fi networks, but you
**absolutely do not want to expose ports to the public Internet**:

1.  Install **[Tailscale](https://tailscale.com/)** (free, with
    one-click installation on Windows / Mac / Linux / iOS / Android).

2.  Create a shared Tailnet for the team and invite members to join.

3.  Each device will receive its own private IP address (for example,
    `100.80.90.100`).

4.  Configure `.env`:

    ``` env
    NEXT_PUBLIC_API_URL=http://100.80.90.100:4000/api
    FRONTEND_URL=http://100.80.90.100:3000
    ```

5.  Run the development server with `-H 0.0.0.0` and send
    `http://100.80.90.100:3000` to colleagues who have connected to
    Tailscale. All data is encrypted end-to-end over the private
    WireGuard protocol.

------------------------------------------------------------------------

### Option 3: Run the Full Stack through Docker on an Internal Server (On-Premise)

If your organization has a desktop computer or internal server in the
office:

1.  Clone the source code onto that machine.

2.  Create the corresponding `.env` file.

3.  Run a single command with Docker Compose Production:

    ``` bash
    docker compose -f docker-compose.prod.yml up -d --build
    ```

4.  PostgreSQL, Redis, the NestJS backend, and the Next.js frontend will
    all start automatically as containers. Anyone on the office network
    can access the application using the server's IP address on port
    `3000`.

------------------------------------------------------------------------

## 8. Deployment Guide

LensMath is designed to be flexible and supports two common deployment
models:

------------------------------------------------------------------------

### Option 1: Full-stack Deployment with Docker Compose (VPS / Dedicated Server / Cloud VM)

Suitable when renting a VPS (Ubuntu 22.04 / 24.04 on DigitalOcean,
Hetzner, AWS EC2, Linode, etc.):

#### 1. Install Docker & Docker Compose on the VPS

``` bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

#### 2. Clone the Project and Configure Environment Variables

``` bash
git clone <YOUR_REPOSITORY_URL> /opt/lensmath
cd /opt/lensmath

# Copy the production environment configuration file
cp .env.example .env
nano .env
```

*Enter the production configuration values:*

-   `POSTGRES_PASSWORD`: A strong database password
-   `JWT_SECRET` & `JWT_REFRESH_SECRET`: Random secret strings
-   `FRONTEND_URL`: `https://lensmath.yourdomain.com`
-   `NEXT_PUBLIC_API_URL`: `https://api.lensmath.yourdomain.com/api` (or
    `https://lensmath.yourdomain.com/api` if using an Nginx reverse
    proxy)

#### 3. Start the System

``` bash
# Build and run all services in detached mode
docker compose -f docker-compose.prod.yml up -d --build

# Run the initial database migration
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy --schema=packages/database/prisma/schema.prisma
```

#### 4. Configure Nginx Reverse Proxy & HTTPS SSL Certificates (Optional)

Install Nginx and Certbot to point your domain name to the server and
obtain free HTTPS certificates:

``` bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
```

------------------------------------------------------------------------

### Option 2: Managed Cloud Deployment (Vercel + Render / Railway + Managed Database)

Suitable for a modern Serverless / PaaS architecture with low costs and
automatic scaling:

#### 1. Database (PostgreSQL & Redis)

-   Use **Neon.tech**, **Supabase**, or **Railway PostgreSQL**.
-   Obtain a connection string in the following format:
    `postgresql://user:password@host:5432/lensmath?sslmode=require`.

#### 2. Backend (NestJS) → Deploy to Render / Railway / Fly.io

-   **Root Directory:** `apps/backend` (or the monorepo root).
-   **Build Command:**
    `npm run db:generate && npm run build --workspace=packages/database && npm run build --workspace=apps/backend`
-   **Start Command:** `npm run start:prod --workspace=apps/backend`
-   **Environment Variables:**
    -   `DATABASE_URL`: PostgreSQL URL from Step 1.
    -   `JWT_SECRET`, `JWT_REFRESH_SECRET`: Secret keys.
    -   `FRONTEND_URL`: The frontend's Vercel URL (e.g.,
        `https://lensmath.vercel.app`).
    -   `CLOUDINARY_URL` / `RESEND_API_KEY`: Media/email service keys,
        if applicable.

#### 3. Frontend (Next.js) → Deploy to Vercel

-   Import the GitHub repository into [Vercel](https://vercel.com).
-   **Framework Preset:** `Next.js`.
-   **Root Directory:** `./` (or `apps/frontend`).
-   **Build Command:**
    `npm run build --workspace=packages/database && npm run build --workspace=apps/frontend`
-   **Environment Variables:**
    -   `NEXT_PUBLIC_API_URL`:
        `https://your-backend-service.onrender.com/api`

===================================================================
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

