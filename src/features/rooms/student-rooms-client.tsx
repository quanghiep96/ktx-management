"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BedDouble, Users, DollarSign, Building2, Search, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/page-header";
import { ROOM_STATUS_LABELS, formatCurrency, BUILDING_GENDER_POLICY_LABELS } from "@/lib/utils";

interface Room {
  id: string;
  code: string;
  floor: number;
  capacity: number;
  occupancy: number;
  status: string;
  monthlyPrice: number;
  description: string | null;
  building: { id: string; name: string; code: string; genderPolicy: string };
}

interface StudentRoomsClientProps {
  rooms: Room[];
  activeSemester: { id: string; name: string } | null;
  openPeriod: { id: string } | null;
  studentProfileId: string | null;
  isBanned: boolean;
}

export function StudentRoomsClient({
  rooms,
  activeSemester,
  openPeriod,
  studentProfileId,
  isBanned,
}: StudentRoomsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const filtered = rooms.filter((r) =>
    r.code.toLowerCase().includes(search.toLowerCase()) ||
    r.building.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleRegister = async (room: Room) => {
    if (!activeSemester) {
      toast.error("Không có học kỳ đang hoạt động");
      return;
    }
    if (!openPeriod) {
      toast.error("Hiện tại không có đợt đăng ký nào đang mở");
      return;
    }
    if (isBanned) {
      toast.error("Bạn đang bị cấm đăng ký phòng do vi phạm nội quy");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/student/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: room.id,
          semesterId: activeSemester.id,
          registrationPeriodId: openPeriod.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Có lỗi xảy ra");
      }

      toast.success("Đã gửi đơn đăng ký phòng thành công!");
      setSelectedRoom(null);
      router.push("/student/registrations");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Danh sách phòng ở"
        description={`${rooms.length} phòng trong hệ thống`}
      />

      {isBanned && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Bạn hiện đang bị cấm đăng ký phòng do vi phạm nội quy ký túc xá. Vui lòng liên hệ ban quản lý.
          </AlertDescription>
        </Alert>
      )}

      {!openPeriod && !isBanned && (
        <Alert variant="warning" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Hiện tại không có đợt đăng ký nào đang mở. Bạn có thể xem thông tin phòng nhưng chưa thể đăng ký.
          </AlertDescription>
        </Alert>
      )}

      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm phòng..."
            className="pl-9"
          />
        </div>
        <span className="text-sm text-[var(--muted-foreground)]">{filtered.length} phòng</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((room) => {
          const occupancyPct = room.capacity > 0 ? (room.occupancy / room.capacity) * 100 : 0;
          const isFull = room.status === "FULL" || room.occupancy >= room.capacity;

          return (
            <Card
              key={room.id}
              className={`cursor-pointer hover:shadow-md transition-all ${isFull ? "opacity-70" : "hover:border-[var(--primary)]"}`}
              onClick={() => setSelectedRoom(room)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{room.code}</CardTitle>
                  <Badge
                    variant={
                      room.status === "AVAILABLE" ? "success" :
                      room.status === "FULL" ? "secondary" :
                      room.status === "UNDER_MAINTENANCE" ? "warning" : "destructive"
                    }
                  >
                    {ROOM_STATUS_LABELS[room.status]}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                  <Building2 className="h-3.5 w-3.5" />
                  {room.building.name} · Tầng {room.floor}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
                      <Users className="h-3.5 w-3.5" />
                      Sức chứa
                    </span>
                    <span className="font-medium">{room.occupancy}/{room.capacity}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${occupancyPct >= 100 ? "bg-red-500" : occupancyPct >= 70 ? "bg-amber-500" : "bg-green-500"}`}
                      style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-[var(--primary)]">
                    <DollarSign className="h-3.5 w-3.5" />
                    {formatCurrency(room.monthlyPrice)}/tháng
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-[var(--muted-foreground)]">
          <BedDouble className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Không tìm thấy phòng phù hợp</p>
        </div>
      )}

      {/* Room Detail Dialog */}
      {selectedRoom && (
        <Dialog open={!!selectedRoom} onOpenChange={() => setSelectedRoom(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Chi tiết phòng {selectedRoom.code}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {[
                ["Tòa nhà", selectedRoom.building.name],
                ["Tầng", `Tầng ${selectedRoom.floor}`],
                ["Đối tượng", BUILDING_GENDER_POLICY_LABELS[selectedRoom.building.genderPolicy]],
                ["Sức chứa", `${selectedRoom.occupancy}/${selectedRoom.capacity} người`],
                ["Tiền thuê", `${formatCurrency(selectedRoom.monthlyPrice)}/tháng`],
                ["Trạng thái", ROOM_STATUS_LABELS[selectedRoom.status]],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted-foreground)]">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
              {selectedRoom.description && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium mb-1">Mô tả:</p>
                  <p className="text-sm">{selectedRoom.description}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedRoom(null)}>Đóng</Button>
              {selectedRoom.status === "AVAILABLE" && !isBanned && openPeriod && (
                <Button onClick={() => handleRegister(selectedRoom)} disabled={isLoading}>
                  {isLoading ? "Đang gửi..." : "Đăng ký phòng này"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
