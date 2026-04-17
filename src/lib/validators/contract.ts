import { z } from "zod";

export const createContractSchema = z.object({
  studentId: z.string().min(1, "Vui lòng chọn sinh viên"),
  roomId: z.string().min(1, "Vui lòng chọn phòng"),
  startDate: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
  endDate: z.string().min(1, "Vui lòng chọn ngày kết thúc"),
  monthlyRent: z.coerce.number().min(0, "Tiền thuê phòng không được âm"),
  note: z.string().optional(),
});

export const extensionRequestSchema = z.object({
  contractId: z.string().min(1),
  requestedEndDate: z.string().min(1, "Vui lòng chọn ngày gia hạn"),
  reason: z.string().min(5, "Vui lòng nhập lý do gia hạn"),
});

export type CreateContractInput = z.infer<typeof createContractSchema>;
export type ExtensionRequestInput = z.infer<typeof extensionRequestSchema>;
