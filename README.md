# KTX Management System

Hệ thống quản lý Ký túc xá sinh viên hiện đại, đầy đủ tính năng — được xây dựng với Next.js 16, Prisma, PostgreSQL và Auth.js.

## Công nghệ sử dụng

| Công nghệ | Mục đích |
|-----------|---------|
| **Next.js 16** (App Router) | Framework full-stack |
| **TypeScript** | Type safety |
| **Tailwind CSS** | Styling |
| **shadcn/ui** (custom) | UI components |
| **Prisma** | ORM |
| **PostgreSQL** | Database |
| **Auth.js v5 (NextAuth)** | Authentication (Google SSO + Credentials) |
| **TanStack Table** | Data tables với sorting/filtering/pagination |
| **Recharts** | Biểu đồ doanh thu và lấp đầy |
| **React Hook Form + Zod** | Form validation |
| **Sonner** | Toast notifications |
| **bcryptjs** | Password hashing |

## Cấu trúc thư mục

```
src/
├── app/
│   ├── (admin)/admin/          # Admin portal pages
│   ├── (student)/student/      # Student portal pages
│   ├── (accountant)/accountant/ # Accountant portal pages
│   ├── (public)/               # Public pages
│   ├── api/                    # API routes
│   ├── login/                  # Login page
│   ├── onboarding/             # Student onboarding
│   └── ...
├── components/
│   ├── ui/                     # Base UI components (button, input, card...)
│   └── shared/                 # Shared layout components
├── features/                   # Feature modules
│   ├── dashboard/              # Dashboard charts & data
│   ├── students/               # Student management
│   ├── rooms/                  # Room management
│   ├── registrations/          # Registration approval
│   ├── contracts/              # Contract management
│   ├── payments/               # Payment management
│   ├── violations/             # Violation management
│   ├── accounts/               # Account management
│   └── master-data/            # Buildings, semesters, etc.
├── lib/
│   ├── auth/                   # Auth.js config + session helpers
│   ├── db/                     # Prisma client singleton
│   ├── permissions/            # RBAC helpers
│   ├── utils/                  # Formatting utilities
│   └── validators/             # Zod schemas
└── types/                      # TypeScript type extensions
prisma/
├── schema.prisma               # Complete database schema
└── seed.ts                     # Demo seed data
```

## Cài đặt

### 1. Yêu cầu

- Node.js >= 18
- PostgreSQL >= 14

### 2. Clone và cài đặt dependencies

```bash
git clone <repo-url> ktx-management
cd ktx-management
npm install
```

### 3. Cấu hình môi trường

Tạo file `.env`:

```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/ktx_management"

# Auth.js
AUTH_SECRET="your-super-secret-key-min-32-characters-long"
AUTH_URL="http://localhost:3000"

# Google OAuth
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Cấu hình Google OAuth

1. Vào [Google Cloud Console](https://console.cloud.google.com/)
2. Tạo project hoặc chọn project có sẵn
3. Vào **APIs & Services > Credentials**
4. Tạo **OAuth 2.0 Client ID** (Web application)
5. Thêm Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
6. Copy **Client ID** và **Client Secret** vào `.env`

### 5. Khởi tạo database

```bash
# Tạo database schema
npm run db:push

# Seed demo data
npm run db:seed
```

### 6. Chạy ứng dụng

```bash
npm run dev
```

Truy cập: `http://localhost:3000`

## Tài khoản Demo

Sau khi seed, bạn có thể đăng nhập với các tài khoản sau:

| Vai trò | Email | Mật khẩu |
|---------|-------|---------|
| **Admin** | admin@ktx.edu.vn | admin@123 |
| **Kế toán** | ketoan@ktx.edu.vn | ketoan@123 |
| **Sinh viên** | an.nguyen@student.edu.vn | sinhvien@123 |

> Tất cả 12 tài khoản sinh viên demo đều dùng mật khẩu: `sinhvien@123`

## Tính năng đã hoàn thiện

### Xác thực & Phân quyền
- ✅ Google SSO login
- ✅ Local credentials login (admin/accountant)
- ✅ Student onboarding flow sau lần đăng nhập đầu tiên
- ✅ RBAC middleware bảo vệ routes
- ✅ Server-side permission guards
- ✅ JWT session với role & status

### Admin Portal
- ✅ Dashboard với stats cards và biểu đồ (doanh thu, lấp đầy)
- ✅ Quản lý tòa nhà (CRUD)
- ✅ Quản lý phòng ở (CRUD)
- ✅ Quản lý sinh viên (view list)
- ✅ Duyệt/từ chối đơn đăng ký phòng
- ✅ Xem và chấm dứt hợp đồng
- ✅ Xác nhận/từ chối thanh toán
- ✅ Ghi nhận vi phạm
- ✅ Quản lý học kỳ (CRUD)
- ✅ Quản lý tài khoản (lock/unlock)
- ✅ Nhật ký hệ thống (audit logs)
- ✅ Báo cáo & thống kê
- ✅ Quản lý điện nước (xem giá + hóa đơn)

### Student Portal
- ✅ Dashboard cá nhân
- ✅ Hồ sơ sinh viên
- ✅ Xem danh sách phòng (với filter tìm kiếm)
- ✅ Đăng ký phòng (khi có đợt mở)
- ✅ Xem đơn đăng ký + trạng thái
- ✅ Xem hợp đồng thuê phòng
- ✅ Gửi và xem thanh toán
- ✅ Xem hóa đơn điện nước
- ✅ Xem thông báo (auto-mark-read)
- ✅ Xem lịch sử vi phạm

### Accountant Portal
- ✅ Dashboard với stats tài chính
- ✅ Xác nhận/từ chối thanh toán
- ✅ Xem và cập nhật công nợ

## Commands

```bash
npm run dev              # Dev server
npm run build            # Production build
npm run db:push          # Push schema to DB
npm run db:migrate       # Run migrations
npm run db:seed          # Seed demo data
npm run db:studio        # Prisma Studio UI
npm run db:reset         # Reset DB & re-seed
```

## Database Schema

Các entity chính:
- **User** - Tài khoản người dùng
- **StudentProfile** - Hồ sơ sinh viên
- **Building** - Tòa nhà
- **Room** - Phòng ở
- **Semester** - Học kỳ
- **RegistrationPeriod** - Đợt đăng ký
- **RoomRegistration** - Đơn đăng ký phòng
- **RoomAssignment** - Lịch sử phân phòng
- **RentalContract** - Hợp đồng thuê
- **Payment** - Thanh toán
- **Debt** - Công nợ
- **Refund** - Hoàn tiền
- **UtilityPrice** - Bảng giá điện/nước
- **UtilityReading** - Chỉ số điện/nước
- **UtilityBill** - Hóa đơn điện nước
- **Notification** - Thông báo in-app
- **Violation** - Vi phạm
- **DisciplinaryAction** - Biện pháp kỷ luật
- **AuditLog** - Nhật ký hệ thống

## Định hướng mở rộng

- 💳 **Tích hợp thanh toán online** (VNPay, MoMo API)
- 📱 **Mobile app** (React Native)
- 📧 **Email notifications** (SMTP / Resend)
- 🔑 **Microsoft SSO** (đã cấu hình để dễ mở rộng trong `lib/auth/config.ts`)
- 📊 **Xuất báo cáo CSV/Excel**
- 🔔 **Push notifications**
- 🌐 **Đa ngôn ngữ** (i18n)
- 🌙 **Dark mode**

## Thông tin hệ thống

- **Múi giờ**: Asia/Ho_Chi_Minh (UTC+7)
- **Tiền tệ**: VND
- **Ngôn ngữ UI**: Tiếng Việt
