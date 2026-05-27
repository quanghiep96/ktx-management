import { z } from "zod";

export const createPaymentSchema = z.object({
  contractId: z.string().min(1, "Vui lòng chọn hợp đồng"),
  amount: z.coerce.number().min(1, "Số tiền phải lớn hơn 0"),
  method: z.enum(["CASH", "BANK_TRANSFER", "MOMO", "PAYOS", "OTHER"]),
  note: z.string().optional(),
  proofImageUrl: z.string().url().optional().or(z.literal("")),
});

export const confirmPaymentSchema = z.object({
  paymentId: z.string().min(1),
  note: z.string().optional(),
});

export const rejectPaymentSchema = z.object({
  paymentId: z.string().min(1),
  note: z.string().min(5, "Vui lòng nhập lý do từ chối"),
});

export const createDebtSchema = z.object({
  studentId: z.string().min(1),
  amount: z.coerce.number().min(1, "Số tiền phải lớn hơn 0"),
  dueDate: z.string().min(1, "Vui lòng chọn hạn thanh toán"),
  note: z.string().optional(),
});

export const processRefundSchema = z.object({
  paymentId: z.string().min(1),
  amount: z.coerce.number().min(1, "Số tiền phải lớn hơn 0"),
  reason: z.string().min(5, "Vui lòng nhập lý do hoàn tiền"),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;
export type CreateDebtInput = z.infer<typeof createDebtSchema>;
export type ProcessRefundInput = z.infer<typeof processRefundSchema>;
