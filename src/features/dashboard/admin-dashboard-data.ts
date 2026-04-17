import { db } from "@/lib/db";

export async function getAdminDashboardData() {
  const [
    totalRooms,
    availableRooms,
    activeStudents,
    pendingRegistrations,
    activeContracts,
    pendingPayments,
    unpaidDebts,
    recentRegistrations,
    revenueByMonth,
    buildingOccupancy,
  ] = await Promise.all([
    db.room.count(),
    db.room.count({ where: { status: "AVAILABLE" } }),
    db.studentProfile.count({ where: { onboardingDone: true } }),
    db.roomRegistration.count({ where: { status: "PENDING" } }),
    db.rentalContract.count({ where: { status: "ACTIVE" } }),
    db.payment.count({ where: { status: "PENDING" } }),
    db.debt.aggregate({
      where: { status: "UNPAID" },
      _sum: { amount: true },
    }),
    db.roomRegistration.findMany({
      take: 5,
      orderBy: { submittedAt: "desc" },
      include: {
        student: { include: { user: true } },
        room: { include: { building: true } },
      },
    }),
    // Revenue last 6 months
    db.payment.findMany({
      where: {
        status: "CONFIRMED",
        confirmedAt: {
          gte: new Date(new Date().setMonth(new Date().getMonth() - 6)),
        },
      },
      select: { amount: true, confirmedAt: true },
    }),
    // Building occupancy
    db.building.findMany({
      where: { status: "ACTIVE" },
      include: {
        rooms: {
          select: { capacity: true, occupancy: true },
        },
      },
    }),
  ]);

  const occupiedRooms = totalRooms - availableRooms;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  // Process revenue by month
  const monthlyRevenue: Record<string, number> = {};
  for (const payment of revenueByMonth) {
    if (!payment.confirmedAt) continue;
    const key = `${payment.confirmedAt.getFullYear()}-${String(payment.confirmedAt.getMonth() + 1).padStart(2, "0")}`;
    monthlyRevenue[key] = (monthlyRevenue[key] ?? 0) + Number(payment.amount);
  }

  const revenueChartData = Object.entries(monthlyRevenue)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, revenue]) => {
      const [year, m] = month.split("-");
      return {
        month: `T${parseInt(m)}/${year}`,
        revenue,
      };
    });

  // Building occupancy chart
  const buildingChartData = buildingOccupancy.map((b) => ({
    name: b.name,
    total: b.rooms.reduce((sum, r) => sum + r.capacity, 0),
    occupied: b.rooms.reduce((sum, r) => sum + r.occupancy, 0),
  }));

  return {
    stats: {
      totalRooms,
      occupiedRooms,
      availableRooms,
      occupancyRate,
      activeStudents,
      pendingRegistrations,
      activeContracts,
      pendingPayments,
      unpaidDebts: Number(unpaidDebts._sum.amount ?? 0),
    },
    recentRegistrations,
    revenueChartData,
    buildingChartData,
  };
}
