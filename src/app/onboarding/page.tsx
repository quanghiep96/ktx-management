"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BedDouble, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { onboardingSchema, type OnboardingInput } from "@/lib/validators/auth";

export default function OnboardingPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
  });

  const onSubmit = async (data: OnboardingInput) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/student/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Có lỗi xảy ra");
      }

      toast.success("Hồ sơ đã được tạo thành công!");
      router.push("/student/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Có lỗi xảy ra";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 mb-4">
            <BedDouble className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Hoàn thiện hồ sơ</h1>
          <p className="text-slate-400 text-sm mt-1">
            Vui lòng điền thông tin để hoàn tất đăng ký tài khoản sinh viên
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Student Code */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Mã sinh viên *</Label>
                <Input
                  {...register("studentCode")}
                  placeholder="VD: SV20210001"
                  className="bg-white/10 border-white/20 text-white placeholder:text-slate-500"
                />
                {errors.studentCode && (
                  <p className="text-xs text-red-400">{errors.studentCode.message}</p>
                )}
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Giới tính *</Label>
                <Select onValueChange={(v) => setValue("gender", v as "MALE" | "FEMALE" | "OTHER")}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue placeholder="Chọn giới tính" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Nam</SelectItem>
                    <SelectItem value="FEMALE">Nữ</SelectItem>
                    <SelectItem value="OTHER">Khác</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender && (
                  <p className="text-xs text-red-400">{errors.gender.message}</p>
                )}
              </div>

              {/* Date of Birth */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Ngày sinh *</Label>
                <Input
                  type="date"
                  {...register("dateOfBirth")}
                  className="bg-white/10 border-white/20 text-white"
                />
                {errors.dateOfBirth && (
                  <p className="text-xs text-red-400">{errors.dateOfBirth.message}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Số điện thoại</Label>
                <Input
                  {...register("phone")}
                  placeholder="0901234567"
                  className="bg-white/10 border-white/20 text-white placeholder:text-slate-500"
                />
                {errors.phone && (
                  <p className="text-xs text-red-400">{errors.phone.message}</p>
                )}
              </div>

              {/* Faculty */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Khoa/Viện *</Label>
                <Input
                  {...register("faculty")}
                  placeholder="VD: Công nghệ thông tin"
                  className="bg-white/10 border-white/20 text-white placeholder:text-slate-500"
                />
                {errors.faculty && (
                  <p className="text-xs text-red-400">{errors.faculty.message}</p>
                )}
              </div>

              {/* Class */}
              <div className="space-y-1.5">
                <Label className="text-slate-300">Lớp *</Label>
                <Input
                  {...register("className")}
                  placeholder="VD: CNTT2021A"
                  className="bg-white/10 border-white/20 text-white placeholder:text-slate-500"
                />
                {errors.className && (
                  <p className="text-xs text-red-400">{errors.className.message}</p>
                )}
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label className="text-slate-300">Địa chỉ thường trú</Label>
              <Textarea
                {...register("address")}
                placeholder="Địa chỉ thường trú của bạn"
                className="bg-white/10 border-white/20 text-white placeholder:text-slate-500 resize-none"
                rows={2}
              />
            </div>

            {/* Emergency Contact */}
            <div className="space-y-1.5">
              <Label className="text-slate-300">Người liên hệ khẩn cấp</Label>
              <Input
                {...register("emergencyContact")}
                placeholder="Tên người thân - Số điện thoại"
                className="bg-white/10 border-white/20 text-white placeholder:text-slate-500"
              />
            </div>

            <Button type="submit" className="w-full gap-2" disabled={isLoading}>
              {isLoading ? (
                "Đang lưu..."
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Hoàn tất đăng ký
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
