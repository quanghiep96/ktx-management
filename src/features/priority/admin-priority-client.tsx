"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2, XCircle, Clock, FileText,
  Users, Filter, Loader2, ChevronDown,
} from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card";
import { cn, formatDateTime } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface PriorityGroup {
  id: string;
  name: string;
  description: string | null;
  priority: number;
  requiredDocuments: Array<{ name: string; description: string }> | null;
  _count: { students: number; applications: number };
}

interface Application {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  note: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  documents: Array<{ key: string; name: string; url: string; originalName: string }>;
  student: {
    id: string;
    studentCode: string;
    user: { name: string | null; email: string | null };
  };
  priorityGroup: { id: string; name: string };
  reviewedBy: { name: string } | null;
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Chờ duyệt", className: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  APPROVED: { label: "Đã duyệt", className: "bg-green-100 text-green-800 border-green-300" },
  REJECTED: { label: "Từ chối", className: "bg-red-100 text-red-800 border-red-300" },
};

interface Props {
  priorityGroups: PriorityGroup[];
  applications: Application[];
}

export function AdminPriorityClient({ priorityGroups, applications: initialApplications }: Props) {
  const [applications, setApplications] = useState(initialApplications);
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<"pending" | "all" | "groups">("pending");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(false);

  const pending = applications.filter((a) => a.status === "PENDING");
  const reviewed = applications.filter((a) => a.status !== "PENDING");

  const openApprove = (app: Application) => { setSelectedApp(app); setReviewNote(""); setApproveOpen(true); };
  const openReject = (app: Application) => { setSelectedApp(app); setReviewNote(""); setRejectOpen(true); };

  const handleApprove = async () => {
    if (!selectedApp) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/priority-applications/${selectedApp.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      toast.success("Đã phê duyệt đơn đăng ký");
      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedApp.id
            ? { ...a, status: "APPROVED", reviewNote, reviewedAt: new Date().toISOString() }
            : a
        )
      );
      setApproveOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    if (!reviewNote.trim()) { toast.error("Vui lòng nhập lý do từ chối"); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/priority-applications/${selectedApp.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      toast.success("Đã từ chối đơn đăng ký");
      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedApp.id
            ? { ...a, status: "REJECTED", reviewNote, reviewedAt: new Date().toISOString() }
            : a
        )
      );
      setRejectOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  };

  const appColumns: ColumnDef<Application>[] = [
    {
      id: "studentInfo",
      accessorFn: (row) => `${row.student.studentCode} ${row.student.user.name ?? ""}`,
      header: "Sinh viên",
      cell: ({ row }) => {
        const s = row.original.student;
        return (
          <div>
            <p className="font-medium text-sm">{s.user.name ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{s.studentCode}</p>
          </div>
        );
      },
    },
    {
      accessorKey: "priorityGroup",
      header: "Diện ưu tiên",
      cell: ({ row }) => <span className="text-sm">{row.original.priorityGroup.name}</span>,
    },
    {
      accessorKey: "documents",
      header: "Giấy tờ",
      cell: ({ row }) => {
        const docs = row.original.documents;
        const appId = row.original.id;
        return (
          <div>
            <button
              className="flex items-center gap-1 text-xs text-blue-600 hover:underline py-1"
              onClick={() => setExpandedDocs((p) => ({ ...p, [appId]: !p[appId] }))}
            >
              Xem {docs.length} tài liệu
              <ChevronDown className={cn("h-3 w-3 transition-transform", expandedDocs[appId] && "rotate-180")} />
            </button>
            {expandedDocs[appId] && (
              <div className="space-y-1 pt-1">
                {docs.map((doc) => (
                  <a
                    key={doc.key}
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline"
                  >
                    <FileText className="h-3 w-3 shrink-0" />
                    <span>{doc.name}</span>
                    <span className="text-muted-foreground">({doc.originalName})</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Ngày gửi",
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatDateTime(row.original.createdAt)}</span>,
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => {
        const cfg = STATUS_CONFIG[row.original.status];
        return <Badge variant="outline" className={cn("text-xs", cfg.className)}>{cfg.label}</Badge>;
      },
    },
    {
      id: "actions",
      header: "Thao tác",
      cell: ({ row }) => {
        const app = row.original;
        if (app.status !== "PENDING") {
          return (
            <span className="text-xs text-muted-foreground">
              {app.reviewedAt ? formatDateTime(app.reviewedAt) : "—"}
            </span>
          );
        }
        return (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="text-green-600 hover:text-green-700 border-green-200" onClick={() => openApprove(app)}>
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Duyệt
            </Button>
            <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 border-red-200" onClick={() => openReject(app)}>
              <XCircle className="h-3.5 w-3.5 mr-1" />Từ chối
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pending.length}</p>
                <p className="text-xs text-muted-foreground">Chờ duyệt</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.filter((a) => a.status === "APPROVED").length}</p>
                <p className="text-xs text-muted-foreground">Đã duyệt</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-red-100 flex items-center justify-center">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.filter((a) => a.status === "REJECTED").length}</p>
                <p className="text-xs text-muted-foreground">Từ chối</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-blue-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{applications.length}</p>
                <p className="text-xs text-muted-foreground">Tổng đơn</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tab navigation */}
      <div className="flex items-center gap-1 border-b pb-0">
        {(["pending", "all", "groups"] as const).map((tab) => {
          const labels = { pending: "Chờ xét duyệt", all: "Tất cả", groups: "Diện ưu tiên" };
          const icons = { pending: Clock, all: Filter, groups: Users };
          const Icon = icons[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {labels[tab]}
              {tab === "pending" && pending.length > 0 && (
                <span className="ml-1 rounded-full bg-yellow-500 text-white text-xs px-1.5 py-0.5 leading-none">
                  {pending.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {activeTab === "pending" && (
          <DataTable
            columns={appColumns}
            data={pending}
            searchKey="studentInfo"
            searchPlaceholder="Tìm theo mã sinh viên..."
          />
        )}
        {activeTab === "all" && (
          <DataTable
            columns={appColumns}
            data={applications}
            searchKey="studentInfo"
            searchPlaceholder="Tìm theo mã sinh viên..."
          />
        )}
        {activeTab === "groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {priorityGroups.map((g) => (
              <Card key={g.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    <span>{g.name}</span>
                    <Badge variant="secondary">{g._count.students} sinh viên</Badge>
                  </CardTitle>
                  {g.description && (
                    <p className="text-xs text-muted-foreground">{g.description}</p>
                  )}
                </CardHeader>
                <CardContent>
                  {g.requiredDocuments && g.requiredDocuments.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Giấy tờ bắt buộc:</p>
                      {g.requiredDocuments.map((doc, i) => (
                        <div key={i} className="text-xs space-y-0.5">
                          <p className="font-medium">• {doc.name}</p>
                          <p className="text-muted-foreground pl-3">{doc.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Approve dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Phê duyệt đơn đăng ký
            </DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border p-3 space-y-1 bg-muted/30">
                <p className="text-sm font-medium">{selectedApp.student.user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedApp.student.studentCode} — {selectedApp.priorityGroup.name}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Ghi chú (không bắt buộc)</Label>
                <Textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="VD: Hồ sơ hợp lệ, đã xác nhận..."
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>Huỷ</Button>
            <Button onClick={handleApprove} disabled={loading} className="bg-green-600 hover:bg-green-700">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Xác nhận duyệt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              Từ chối đơn đăng ký
            </DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border p-3 space-y-1 bg-muted/30">
                <p className="text-sm font-medium">{selectedApp.student.user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedApp.student.studentCode} — {selectedApp.priorityGroup.name}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Lý do từ chối <span className="text-red-500">*</span></Label>
                <Textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="VD: Giấy tờ không hợp lệ, thiếu thông tin xác nhận..."
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Huỷ</Button>
            <Button onClick={handleReject} disabled={loading} variant="destructive">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Xác nhận từ chối"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
