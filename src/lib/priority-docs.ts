/**
 * Required documents per priority group.
 * Key matches the PriorityGroup.id values seeded in the database.
 * Each document has a name and description shown to the student.
 */
export interface RequiredDoc {
  key: string;        // unique key for this doc slot
  name: string;       // short label shown in UI
  description: string; // what exactly needs to be uploaded
}

export const PRIORITY_REQUIRED_DOCS: Record<string, RequiredDoc[]> = {
  "pg-1": [
    {
      key: "chinh_sach_xac_nhan",
      name: "Giấy xác nhận đối tượng chính sách",
      description:
        "Giấy xác nhận gia đình thương binh, liệt sĩ, người có công với cách mạng do cơ quan Lao động – Thương binh và Xã hội cấp (file PDF hoặc DOCX)",
    },
    {
      key: "giay_khai_sinh",
      name: "Giấy khai sinh (bản sao công chứng)",
      description:
        "Bản sao có công chứng giấy khai sinh của sinh viên để chứng minh quan hệ huyết thống với đối tượng chính sách (file PDF hoặc DOCX)",
    },
  ],
  "pg-2": [
    {
      key: "xac_nhan_vung_kho_khan",
      name: "Xác nhận cư trú tại vùng kinh tế khó khăn",
      description:
        "Giấy xác nhận của UBND xã/phường/thị trấn nơi thường trú, xác nhận địa phương thuộc danh sách vùng kinh tế – xã hội đặc biệt khó khăn (file PDF hoặc DOCX)",
    },
    {
      key: "ho_khau_thuong_tru",
      name: "Hộ khẩu hoặc giấy xác nhận thường trú",
      description:
        "Bản sao hộ khẩu gia đình hoặc giấy xác nhận đăng ký thường trú tại địa phương khó khăn (file PDF hoặc DOCX)",
    },
  ],
  "pg-3": [
    {
      key: "xac_nhan_ho_ngheo",
      name: "Giấy xác nhận hộ nghèo / cận nghèo",
      description:
        "Giấy xác nhận hộ nghèo hoặc cận nghèo trong năm học hiện tại do UBND xã/phường/thị trấn cấp (file PDF hoặc DOCX)",
    },
    {
      key: "ho_khau_gia_dinh",
      name: "Hộ khẩu gia đình (bản sao)",
      description:
        "Bản sao hộ khẩu hoặc sổ đăng ký tạm trú của hộ gia đình để đối chiếu thông tin (file PDF hoặc DOCX)",
    },
  ],
};

export const PRIORITY_APPLICATION_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ xét duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
};
