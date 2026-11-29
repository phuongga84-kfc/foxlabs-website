export const STUDENT_FIELDS = ['studentCode', 'fullName', 'dateOfBirth', 'address', 'phone', 'email', 'gender', 'ethnicity', 'position'] as const;
export const FIELD_LABELS: Record<string, string> = {
  studentCode: 'Mã sinh viên', fullName: 'Họ tên', dateOfBirth: 'Ngày sinh', address: 'Địa chỉ', phone: 'Số điện thoại', email: 'Email', gender: 'Giới tính', ethnicity: 'Dân tộc', position: 'Chức vụ',
};
