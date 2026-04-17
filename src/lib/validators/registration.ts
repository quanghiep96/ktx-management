import { z } from "zod";

export const roomRegistrationSchema = z.object({
  roomId: z.string().min(1, "Vui lòng chọn phòng"),
  semesterId: z.string().min(1, "Vui lòng chọn học kỳ"),
  registrationPeriodId: z.string().optional(),
  note: z.string().optional(),
});

export const approveRegistrationSchema = z.object({
  registrationId: z.string().min(1),
  note: z.string().optional(),
});

export const rejectRegistrationSchema = z.object({
  registrationId: z.string().min(1),
  rejectionReason: z.string().min(5, "Vui lòng nhập lý do từ chối"),
});

export type RoomRegistrationInput = z.infer<typeof roomRegistrationSchema>;
export type ApproveRegistrationInput = z.infer<typeof approveRegistrationSchema>;
export type RejectRegistrationInput = z.infer<typeof rejectRegistrationSchema>;
