import { z } from "zod";

export const buildingSchema = z.object({
  code: z.string().min(1, "Mã tòa nhà không được trống"),
  name: z.string().min(2, "Tên tòa nhà phải có ít nhất 2 ký tự"),
  genderPolicy: z.enum(["MALE_ONLY", "FEMALE_ONLY", "MIXED"]),
  floors: z.coerce.number().min(1, "Số tầng phải lớn hơn 0"),
  status: z.enum(["ACTIVE", "INACTIVE", "UNDER_MAINTENANCE"]),
  description: z.string().optional(),
});

export const roomSchema = z.object({
  code: z.string().min(1, "Mã phòng không được trống"),
  buildingId: z.string().min(1, "Vui lòng chọn tòa nhà"),
  floor: z.coerce.number().min(1, "Tầng phải lớn hơn 0"),
  capacity: z.coerce.number().min(1, "Sức chứa phải lớn hơn 0"),
  status: z.enum(["AVAILABLE", "FULL", "UNDER_MAINTENANCE", "CLOSED"]),
  monthlyPrice: z.coerce.number().min(0, "Giá phòng không được âm"),
  description: z.string().optional(),
});

export type BuildingInput = z.infer<typeof buildingSchema>;
export type RoomInput = z.infer<typeof roomSchema>;
