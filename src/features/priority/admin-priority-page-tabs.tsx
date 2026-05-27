"use client";

import { useState } from "react";
import { Shield, ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  pendingCount: number;
  groupsContent: React.ReactNode;
  applicationsContent: React.ReactNode;
}

export function AdminPriorityPageTabs({ pendingCount, groupsContent, applicationsContent }: Props) {
  const [tab, setTab] = useState<"groups" | "applications">("groups");

  return (
    <div>
      <div className="flex items-center gap-1 border-b mb-6">
        <button
          onClick={() => setTab("groups")}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
            tab === "groups"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Shield className="h-3.5 w-3.5" />
          Danh sách nhóm
        </button>
        <button
          onClick={() => setTab("applications")}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
            tab === "applications"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          Xét duyệt đơn
          {pendingCount > 0 && (
            <span className="ml-1 rounded-full bg-yellow-500 text-white text-xs px-1.5 py-0.5 leading-none">
              {pendingCount}
            </span>
          )}
        </button>
      </div>
      {tab === "groups" ? groupsContent : applicationsContent}
    </div>
  );
}
