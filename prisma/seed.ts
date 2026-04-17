import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding KTX Management database...");

  // ─── Priority Groups ───────────────────────────────────────
  const pg1 = await prisma.priorityGroup.upsert({
    where: { id: "pg-1" },
    update: {},
    create: {
      id: "pg-1",
      name: "Đối tượng chính sách",
      description: "Con em gia đình chính sách, thương binh, liệt sĩ",
      priority: 1,
    },
  });

  const pg2 = await prisma.priorityGroup.upsert({
    where: { id: "pg-2" },
    update: {},
    create: {
      id: "pg-2",
      name: "Sinh viên vùng khó khăn",
      description: "Sinh viên đến từ vùng có điều kiện kinh tế khó khăn",
      priority: 2,
    },
  });

  const pg3 = await prisma.priorityGroup.upsert({
    where: { id: "pg-3" },
    update: {},
    create: {
      id: "pg-3",
      name: "Hộ nghèo / Cận nghèo",
      description: "Sinh viên thuộc hộ nghèo hoặc cận nghèo",
      priority: 3,
    },
  });

  console.log("✓ Priority groups created");

  // ─── Buildings ─────────────────────────────────────────────
  const buildingA = await prisma.building.upsert({
    where: { code: "A" },
    update: {},
    create: {
      code: "A",
      name: "Tòa nhà A",
      genderPolicy: "MALE_ONLY",
      floors: 5,
      status: "ACTIVE",
      description: "Tòa nhà dành cho nam sinh viên",
    },
  });

  const buildingB = await prisma.building.upsert({
    where: { code: "B" },
    update: {},
    create: {
      code: "B",
      name: "Tòa nhà B",
      genderPolicy: "FEMALE_ONLY",
      floors: 5,
      status: "ACTIVE",
      description: "Tòa nhà dành cho nữ sinh viên",
    },
  });

  const buildingC = await prisma.building.upsert({
    where: { code: "C" },
    update: {},
    create: {
      code: "C",
      name: "Tòa nhà C",
      genderPolicy: "MIXED",
      floors: 6,
      status: "ACTIVE",
      description: "Tòa nhà hỗn hợp",
    },
  });

  console.log("✓ Buildings created");

  // ─── Rooms ─────────────────────────────────────────────────
  const roomsData = [
    // Building A - Male rooms
    { code: "A101", buildingId: buildingA.id, floor: 1, capacity: 6, occupancy: 5, status: "AVAILABLE" as const, monthlyPrice: 450000 },
    { code: "A102", buildingId: buildingA.id, floor: 1, capacity: 6, occupancy: 6, status: "FULL" as const, monthlyPrice: 450000 },
    { code: "A103", buildingId: buildingA.id, floor: 1, capacity: 4, occupancy: 3, status: "AVAILABLE" as const, monthlyPrice: 550000 },
    { code: "A201", buildingId: buildingA.id, floor: 2, capacity: 6, occupancy: 4, status: "AVAILABLE" as const, monthlyPrice: 450000 },
    { code: "A202", buildingId: buildingA.id, floor: 2, capacity: 6, occupancy: 6, status: "FULL" as const, monthlyPrice: 450000 },
    { code: "A301", buildingId: buildingA.id, floor: 3, capacity: 4, occupancy: 0, status: "UNDER_MAINTENANCE" as const, monthlyPrice: 550000 },
    { code: "A302", buildingId: buildingA.id, floor: 3, capacity: 6, occupancy: 2, status: "AVAILABLE" as const, monthlyPrice: 450000 },
    // Building B - Female rooms
    { code: "B101", buildingId: buildingB.id, floor: 1, capacity: 6, occupancy: 5, status: "AVAILABLE" as const, monthlyPrice: 450000 },
    { code: "B102", buildingId: buildingB.id, floor: 1, capacity: 6, occupancy: 6, status: "FULL" as const, monthlyPrice: 450000 },
    { code: "B103", buildingId: buildingB.id, floor: 1, capacity: 4, occupancy: 2, status: "AVAILABLE" as const, monthlyPrice: 550000 },
    { code: "B201", buildingId: buildingB.id, floor: 2, capacity: 6, occupancy: 5, status: "AVAILABLE" as const, monthlyPrice: 450000 },
    { code: "B202", buildingId: buildingB.id, floor: 2, capacity: 4, occupancy: 4, status: "FULL" as const, monthlyPrice: 550000 },
    // Building C - Mixed rooms
    { code: "C101", buildingId: buildingC.id, floor: 1, capacity: 4, occupancy: 2, status: "AVAILABLE" as const, monthlyPrice: 650000 },
    { code: "C102", buildingId: buildingC.id, floor: 1, capacity: 4, occupancy: 3, status: "AVAILABLE" as const, monthlyPrice: 650000 },
    { code: "C201", buildingId: buildingC.id, floor: 2, capacity: 4, occupancy: 0, status: "AVAILABLE" as const, monthlyPrice: 650000 },
    { code: "C202", buildingId: buildingC.id, floor: 2, capacity: 4, occupancy: 4, status: "FULL" as const, monthlyPrice: 650000 },
  ];

  const rooms: Record<string, { id: string }> = {};
  for (const room of roomsData) {
    const r = await prisma.room.upsert({
      where: { code: room.code },
      update: {},
      create: room,
    });
    rooms[room.code] = r;
  }
  console.log("✓ Rooms created");

  // ─── Semesters ─────────────────────────────────────────────
  const sem1 = await prisma.semester.upsert({
    where: { id: "sem-2024-1" },
    update: {},
    create: {
      id: "sem-2024-1",
      name: "Học kỳ 1 - 2024/2025",
      startDate: new Date("2024-09-01"),
      endDate: new Date("2025-01-15"),
      status: "CLOSED",
    },
  });

  const sem2 = await prisma.semester.upsert({
    where: { id: "sem-2024-2" },
    update: {},
    create: {
      id: "sem-2024-2",
      name: "Học kỳ 2 - 2024/2025",
      startDate: new Date("2025-02-01"),
      endDate: new Date("2025-06-30"),
      status: "ACTIVE",
    },
  });

  console.log("✓ Semesters created");

  // ─── Registration Period ────────────────────────────────────
  await prisma.registrationPeriod.upsert({
    where: { id: "rp-2024-2" },
    update: {},
    create: {
      id: "rp-2024-2",
      semesterId: sem2.id,
      startDate: new Date("2025-01-15"),
      endDate: new Date("2025-01-31"),
      status: "OPEN",
      description: "Đợt đăng ký phòng cho học kỳ 2 năm 2024/2025",
    },
  });

  console.log("✓ Registration periods created");

  // ─── Rental Terms ───────────────────────────────────────────
  await prisma.rentalTerm.createMany({
    skipDuplicates: true,
    data: [
      { id: "rt-1", name: "1 học kỳ", months: 5, description: "Thuê 1 học kỳ (khoảng 5 tháng)" },
      { id: "rt-2", name: "1 năm học", months: 10, description: "Thuê 1 năm học (2 học kỳ)" },
      { id: "rt-3", name: "1 năm dương lịch", months: 12, description: "Thuê theo năm dương lịch" },
    ],
  });

  // ─── Utility Prices ────────────────────────────────────────
  await prisma.utilityPrice.createMany({
    skipDuplicates: true,
    data: [
      { id: "up-elec-1", type: "ELECTRICITY", unitPrice: 3500, effectiveFrom: new Date("2024-01-01") },
      { id: "up-water-1", type: "WATER", unitPrice: 15000, effectiveFrom: new Date("2024-01-01") },
    ],
  });

  console.log("✓ Utility prices created");

  // ─── Users ─────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin@123", 10);
  const accountantPassword = await bcrypt.hash("ketoan@123", 10);
  const studentPassword = await bcrypt.hash("sinhvien@123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@ktx.edu.vn" },
    update: {},
    create: {
      email: "admin@ktx.edu.vn",
      name: "Nguyễn Quản Trị",
      passwordHash: adminPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const accountant = await prisma.user.upsert({
    where: { email: "ketoan@ktx.edu.vn" },
    update: {},
    create: {
      email: "ketoan@ktx.edu.vn",
      name: "Trần Kế Toán",
      passwordHash: accountantPassword,
      role: "ACCOUNTANT",
      status: "ACTIVE",
    },
  });

  console.log("✓ Admin and accountant created");

  // ─── Students ──────────────────────────────────────────────
  const studentsData = [
    { name: "Nguyễn Văn An", email: "an.nguyen@student.edu.vn", code: "SV21001", gender: "MALE" as const, faculty: "Công nghệ thông tin", className: "CNTT2021A", dob: "2003-05-15", pgId: pg1.id },
    { name: "Trần Thị Bích", email: "bich.tran@student.edu.vn", code: "SV21002", gender: "FEMALE" as const, faculty: "Kinh tế", className: "KT2021B", dob: "2003-08-20", pgId: pg2.id },
    { name: "Lê Hoàng Cường", email: "cuong.le@student.edu.vn", code: "SV21003", gender: "MALE" as const, faculty: "Điện tử", className: "DT2021A", dob: "2003-03-10", pgId: null },
    { name: "Phạm Thị Dung", email: "dung.pham@student.edu.vn", code: "SV21004", gender: "FEMALE" as const, faculty: "Kế toán", className: "KT2021A", dob: "2003-11-25", pgId: pg3.id },
    { name: "Hoàng Văn Em", email: "em.hoang@student.edu.vn", code: "SV21005", gender: "MALE" as const, faculty: "Công nghệ thông tin", className: "CNTT2021B", dob: "2002-07-01", pgId: null },
    { name: "Vũ Thị Phương", email: "phuong.vu@student.edu.vn", code: "SV21006", gender: "FEMALE" as const, faculty: "Ngôn ngữ Anh", className: "NNA2021A", dob: "2003-09-14", pgId: pg1.id },
    { name: "Đặng Văn Giang", email: "giang.dang@student.edu.vn", code: "SV21007", gender: "MALE" as const, faculty: "Xây dựng", className: "XD2021A", dob: "2003-01-30", pgId: null },
    { name: "Bùi Thị Hằng", email: "hang.bui@student.edu.vn", code: "SV21008", gender: "FEMALE" as const, faculty: "Y khoa", className: "YK2021A", dob: "2002-12-05", pgId: pg2.id },
    { name: "Ngô Văn Inh", email: "inh.ngo@student.edu.vn", code: "SV21009", gender: "MALE" as const, faculty: "Luật", className: "L2021A", dob: "2003-04-18", pgId: null },
    { name: "Mai Thị Kim", email: "kim.mai@student.edu.vn", code: "SV21010", gender: "FEMALE" as const, faculty: "Công nghệ thông tin", className: "CNTT2021C", dob: "2003-06-22", pgId: pg3.id },
    { name: "Phan Văn Long", email: "long.phan@student.edu.vn", code: "SV22001", gender: "MALE" as const, faculty: "Kinh tế", className: "KT2022A", dob: "2004-02-08", pgId: null },
    { name: "Lý Thị Minh", email: "minh.ly@student.edu.vn", code: "SV22002", gender: "FEMALE" as const, faculty: "Điện tử", className: "DT2022B", dob: "2004-07-15", pgId: pg1.id },
  ];

  const studentProfiles: Record<string, { id: string; userId: string }> = {};

  for (const s of studentsData) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        name: s.name,
        passwordHash: studentPassword,
        role: "STUDENT",
        status: "ACTIVE",
      },
    });

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        studentCode: s.code,
        gender: s.gender,
        dateOfBirth: new Date(s.dob),
        phone: `09${Math.floor(10000000 + Math.random() * 90000000)}`,
        faculty: s.faculty,
        className: s.className,
        priorityGroupId: s.pgId,
        onboardingDone: true,
      },
    });

    studentProfiles[s.code] = { id: profile.id, userId: user.id };
  }

  console.log("✓ Students created");

  // ─── Room Assignments & Contracts ──────────────────────────
  const contractsData = [
    { studentCode: "SV21001", roomCode: "A101", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21003", roomCode: "A201", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21005", roomCode: "A302", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21007", roomCode: "A302", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21002", roomCode: "B101", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21004", roomCode: "B103", start: "2024-09-01", end: "2025-06-30", rent: 550000 },
    { studentCode: "SV21006", roomCode: "B201", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21008", roomCode: "B201", start: "2024-09-01", end: "2025-06-30", rent: 450000 },
    { studentCode: "SV21009", roomCode: "C101", start: "2024-09-01", end: "2025-06-30", rent: 650000 },
    { studentCode: "SV21010", roomCode: "C102", start: "2024-09-01", end: "2025-06-30", rent: 650000 },
    { studentCode: "SV22001", roomCode: "C102", start: "2025-02-01", end: "2025-06-30", rent: 650000 },
    { studentCode: "SV22002", roomCode: "B103", start: "2025-02-01", end: "2025-06-30", rent: 550000 },
  ];

  const createdContracts: Array<{ id: string; studentCode: string; studentProfileId: string }> = [];

  for (const c of contractsData) {
    const profile = studentProfiles[c.studentCode];
    const room = rooms[c.roomCode];
    if (!profile || !room) continue;

    // Check if contract exists
    const existingContract = await prisma.rentalContract.findFirst({
      where: { studentId: profile.id, roomId: room.id },
    });

    let contract;
    if (!existingContract) {
      contract = await prisma.rentalContract.create({
        data: {
          studentId: profile.id,
          roomId: room.id,
          startDate: new Date(c.start),
          endDate: new Date(c.end),
          monthlyRent: c.rent,
          status: "ACTIVE",
        },
      });

      // Room assignment
      await prisma.roomAssignment.create({
        data: {
          studentId: profile.id,
          roomId: room.id,
          isActive: true,
        },
      });
    } else {
      contract = existingContract;
    }

    createdContracts.push({ id: contract.id, studentCode: c.studentCode, studentProfileId: profile.id });
  }

  console.log("✓ Contracts and assignments created");

  // ─── Registrations (Pending) ────────────────────────────────
  await prisma.roomRegistration.upsert({
    where: { id: "reg-demo-1" },
    update: {},
    create: {
      id: "reg-demo-1",
      studentId: studentProfiles["SV22001"]?.id ?? "",
      roomId: rooms["C201"]?.id ?? "",
      semesterId: sem2.id,
      registrationPeriodId: "rp-2024-2",
      status: "PENDING",
    },
  });

  await prisma.roomRegistration.upsert({
    where: { id: "reg-demo-2" },
    update: {},
    create: {
      id: "reg-demo-2",
      studentId: studentProfiles["SV22002"]?.id ?? "",
      roomId: rooms["B201"]?.id ?? "",
      semesterId: sem2.id,
      registrationPeriodId: "rp-2024-2",
      status: "PENDING",
    },
  });

  console.log("✓ Sample registrations created");

  // ─── Payments ──────────────────────────────────────────────
  for (const contract of createdContracts.slice(0, 8)) {
    const existingPayment = await prisma.payment.findFirst({
      where: { contractId: contract.id, status: "CONFIRMED" },
    });

    if (!existingPayment) {
      await prisma.payment.create({
        data: {
          contractId: contract.id,
          studentId: contract.studentProfileId,
          amount: 450000,
          method: "BANK_TRANSFER",
          status: "CONFIRMED",
          paidAt: new Date("2025-02-05"),
          confirmedAt: new Date("2025-02-06"),
          confirmedById: admin.id,
          note: "Thanh toán tháng 2/2025",
        },
      });
    }
  }

  // A few pending payments
  for (const contract of createdContracts.slice(8, 10)) {
    const existingPayment = await prisma.payment.findFirst({
      where: { contractId: contract.id, status: "PENDING" },
    });

    if (!existingPayment) {
      await prisma.payment.create({
        data: {
          contractId: contract.id,
          studentId: contract.studentProfileId,
          amount: 650000,
          method: "MOMO",
          status: "PENDING",
          paidAt: new Date(),
          note: "Thanh toán tháng 3/2025 - chờ xác nhận",
        },
      });
    }
  }

  console.log("✓ Payments created");

  // ─── Debts ─────────────────────────────────────────────────
  const sv9Profile = studentProfiles["SV21009"];
  if (sv9Profile) {
    await prisma.debt.upsert({
      where: { id: "debt-demo-1" },
      update: {},
      create: {
        id: "debt-demo-1",
        studentId: sv9Profile.id,
        amount: 650000,
        dueDate: new Date("2025-03-31"),
        status: "UNPAID",
        note: "Chưa thanh toán tiền thuê phòng tháng 2/2025",
      },
    });
  }

  console.log("✓ Debts created");

  // ─── Violations ─────────────────────────────────────────────
  const sv5Profile = studentProfiles["SV21005"];
  if (sv5Profile) {
    const violation = await prisma.violation.upsert({
      where: { id: "vio-demo-1" },
      update: {},
      create: {
        id: "vio-demo-1",
        studentId: sv5Profile.id,
        category: "Vi phạm nội quy",
        level: "WARNING",
        description: "Gây ồn ào vào ban đêm sau 22h, ảnh hưởng đến sinh viên khác",
        occurredAt: new Date("2025-01-15"),
      },
    });

    await prisma.disciplinaryAction.upsert({
      where: { id: "da-demo-1" },
      update: {},
      create: {
        id: "da-demo-1",
        violationId: violation.id,
        actionType: "WRITTEN_WARNING",
        actionStart: new Date("2025-01-16"),
        note: "Cảnh cáo bằng văn bản lần 1",
        blockReRegistration: false,
      },
    });
  }

  console.log("✓ Violations created");

  // ─── Notifications ──────────────────────────────────────────
  for (const [code, profile] of Object.entries(studentProfiles).slice(0, 5)) {
    await prisma.notification.create({
      data: {
        recipientId: profile.userId,
        senderId: admin.id,
        title: "Chào mừng đến với KTX Management",
        content: "Hệ thống quản lý ký túc xá đã sẵn sàng. Bạn có thể xem thông tin phòng, hợp đồng và thanh toán ngay bây giờ.",
        type: "GENERAL",
      },
    });
  }

  // Payment reminder notification
  if (sv9Profile) {
    await prisma.notification.create({
      data: {
        recipientId: sv9Profile.userId,
        senderId: admin.id,
        title: "Nhắc nhở thanh toán tiền phòng",
        content: "Bạn còn khoản tiền phòng tháng 2/2025 chưa thanh toán. Hạn cuối là ngày 31/03/2025.",
        type: "PAYMENT_REMINDER",
      },
    });
  }

  console.log("✓ Notifications created");

  // ─── Audit Logs ─────────────────────────────────────────────
  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "SEED_DATABASE",
      entityType: "System",
      payload: { message: "Initial seed completed" },
    },
  });

  console.log("\n✅ Seeding completed successfully!");
  console.log("\n📋 Demo accounts:");
  console.log("  Admin:      admin@ktx.edu.vn     / admin@123");
  console.log("  Accountant: ketoan@ktx.edu.vn    / ketoan@123");
  console.log("  Student:    an.nguyen@student.edu.vn / sinhvien@123");
  console.log("  (All students use password: sinhvien@123)");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
