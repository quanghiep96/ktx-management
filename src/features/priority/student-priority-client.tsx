"use client";

import { useState, useRef } from "react";
import { toast } from "sonner";
import {
  FileText, Upload, CheckCircle2, Clock, XCircle,
  ChevronDown, Paperclip, Loader2, Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  PRIORITY_REQUIRED_DOCS, PRIORITY_APPLICATION_STATUS_LABELS, type RequiredDoc,
} from "@/lib/priority-docs";
import { formatDateTime } from "@/lib/utils";

interface PriorityGroup {
  id: string;
  name: string;
  description: string | null;
}

interface PriorityApplication {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  note: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  documents: Array<{ key: string; name: string; url: string; originalName: string }>;
  priorityGroup: { id: string; name: string };
  reviewedBy: { name: string } | null;
}

interface Props {
  priorityGroups: PriorityGroup[];
  currentApplications: PriorityApplication[];
  currentPriorityGroup: PriorityGroup | null;
}

const STATUS_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  PENDING: { label: "Chờ xét duyệt", icon: Clock, color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  APPROVED: { label: "Đã duyệt", icon: CheckCircle2, color: "bg-green-100 text-green-800 border-green-200" },
  REJECTED: { label: "Bị từ chối", icon: XCircle, color: "bg-red-100 text-red-800 border-red-200" },
};

export function StudentPriorityClient({ priorityGroups, currentApplications, currentPriorityGroup }: Props) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, { url: string; originalName: string }>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const requiredDocs: RequiredDoc[] = selectedGroupId ? (PRIORITY_REQUIRED_DOCS[selectedGroupId] ?? []) : [];
  const hasPending = currentApplications.some((a) => a.status === "PENDING");
  const hasApproved = currentApplications.some((a) => a.status === "APPROVED");

  const handleFileUpload = async (docKey: string, file: File) => {
    setUploading((prev) => ({ ...prev, [docKey]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Upload thất bại");
      }
      const data = await res.json();
      setUploadedDocs((prev) => ({ ...prev, [docKey]: { url: data.url, originalName: data.originalName } }));
      toast.success(`Đã tải lên: ${file.name}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploading((prev) => ({ ...prev, [docKey]: false }));
    }
  };

  const handleSubmit = async () => {
    if (!selectedGroupId) {
      toast.error("Vui lòng chọn diện ưu tiên");
      return;
    }
    const docs = requiredDocs.map((rd) => {
      const uploaded = uploadedDocs[rd.key];
      return uploaded
        ? { key: rd.key, name: rd.name, url: uploaded.url, originalName: uploaded.originalName }
        : null;
    });
    if (docs.some((d) => d === null)) {
      toast.error("Vui lòng tải lên đầy đủ các giấy tờ bắt buộc");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/priority-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priorityGroupId: selectedGroupId, documents: docs, note }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Gửi đơn thất bại");
      }
      toast.success("Đã gửi đơn đăng ký diện ưu tiên! Admin sẽ xét duyệt sớm.");
      setSelectedGroupId("");
      setNote("");
      setUploadedDocs({});
      window.location.reload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gửi đơn thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Current status banner */}
      {currentPriorityGroup && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="flex items-center gap-3 pt-4 pb-4">
            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
            <div>
              <p className="font-medium text-green-800">Diện ưu tiên hiện tại</p>
              <p className="text-sm text-green-700">{currentPriorityGroup.name}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Application history */}
      {currentApplications.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Lịch sử đăng ký</CardTitle>
            <CardDescription>Các đơn đăng ký diện ưu tiên của bạn</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {currentApplications.map((app) => {
                const cfg = STATUS_CONFIG[app.status];
                const Icon = cfg.icon;
                return (
                  <div key={app.id} className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{app.priorityGroup.name}</span>
                        <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium", cfg.color)}>
                          <Icon className="h-3 w-3" />
                          {cfg.label}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatDateTime(app.createdAt)}</span>
                    </div>

                    {app.reviewNote && (
                      <p className="text-sm text-muted-foreground bg-muted rounded px-3 py-2">
                        <span className="font-medium">Ghi chú từ admin:</span> {app.reviewNote}
                      </p>
                    )}

                    <button
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground py-1"
                      onClick={() => setExpandedDocs((p) => ({ ...p, [app.id]: !p[app.id] }))}
                    >
                      <Paperclip className="h-3 w-3" />
                      Xem giấy tờ đã nộp ({app.documents.length})
                      <ChevronDown className={cn("h-3 w-3 transition-transform", expandedDocs[app.id] && "rotate-180")} />
                    </button>
                    {expandedDocs[app.id] && (
                      <div className="space-y-1 pt-1">
                        {app.documents.map((doc) => (
                          <a
                            key={doc.key}
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-xs text-blue-600 hover:underline"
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
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* New application form */}
      {!hasPending && !hasApproved && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Đăng ký diện ưu tiên</CardTitle>
            <CardDescription>
              Chọn diện ưu tiên và tải lên các giấy tờ chứng minh để được ưu tiên xét phòng và miễn giảm phí.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Group selector */}
            <div className="space-y-1.5">
              <Label>Diện ưu tiên <span className="text-red-500">*</span></Label>
              <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn diện ưu tiên..." />
                </SelectTrigger>
                <SelectContent>
                  {priorityGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Required docs */}
            {selectedGroupId && requiredDocs.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Info className="h-4 w-4 text-blue-500" />
                  Giấy tờ bắt buộc phải nộp
                </div>
                {requiredDocs.map((doc) => {
                  const uploaded = uploadedDocs[doc.key];
                  const isUploading = uploading[doc.key];
                  return (
                    <div key={doc.key} className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium">
                            {doc.name} <span className="text-red-500">*</span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{doc.description}</p>
                        </div>
                        {uploaded && (
                          <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50 shrink-0">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Đã tải lên
                          </Badge>
                        )}
                      </div>

                      {uploaded ? (
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={uploaded.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline truncate"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            {uploaded.originalName}
                          </a>
                          <button
                            onClick={() => setUploadedDocs((p) => { const n = { ...p }; delete n[doc.key]; return n; })}
                            className="text-xs text-red-500 hover:text-red-700 shrink-0"
                          >
                            Xoá
                          </button>
                        </div>
                      ) : (
                        <div>
                          <input
                            type="file"
                            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            className="hidden"
                            ref={(el) => { fileInputRefs.current[doc.key] = el; }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(doc.key, file);
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUploading}
                            onClick={() => fileInputRefs.current[doc.key]?.click()}
                          >
                            {isUploading ? (
                              <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Đang tải lên...</>
                            ) : (
                              <><Upload className="h-3.5 w-3.5 mr-1.5" />Chọn file PDF / DOCX</>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Note */}
            <div className="space-y-1.5">
              <Label>Ghi chú (không bắt buộc)</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Thông tin bổ sung bạn muốn cung cấp cho admin..."
                rows={3}
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting || !selectedGroupId}
              className="w-full"
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Đang gửi...</>
              ) : (
                <><ChevronDown className="h-4 w-4 mr-2" />Gửi đơn đăng ký</>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {hasPending && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="flex items-center gap-3 pt-4 pb-4">
            <Clock className="h-5 w-5 text-yellow-600 shrink-0" />
            <div>
              <p className="font-medium text-yellow-800">Đơn đang chờ xét duyệt</p>
              <p className="text-sm text-yellow-700">Admin đang xem xét hồ sơ của bạn. Vui lòng chờ thông báo.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {hasApproved && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="flex items-center gap-3 pt-4 pb-4">
            <Info className="h-5 w-5 text-blue-600 shrink-0" />
            <p className="text-sm text-blue-700">
              Nếu bạn cần thay đổi diện ưu tiên, vui lòng liên hệ trực tiếp Ban Quản lý Ký túc xá.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
