import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
    email: z.string().email("Email không hợp lệ"),
    password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
});

export const onboardingSchema = z.object({
  studentCode: z.string().min(5, "Mã sinh viên phải có ít nhất 5 ký tự"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], { required_error: "Vui lòng chọn giới tính" }),
  dateOfBirth: z.string().min(1, "Vui lòng nhập ngày sinh"),
  phone: z.string().min(10, "Số điện thoại không hợp lệ").optional().or(z.literal("")),
  faculty: z.string().min(2, "Vui lòng nhập khoa/viện"),
  className: z.string().min(2, "Vui lòng nhập lớp"),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
