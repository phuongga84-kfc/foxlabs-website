export type User = { id: string; username: string; email: string; role: 'ADMIN' | 'BCS' };
export type Classroom = { _id: string; name: string; studentCount: number; memberIds: { _id: string; username: string; email: string; role: 'ADMIN' | 'BCS' }[] };
export type Student = { _id: string; studentCode: string; fullName: string; dateOfBirth: string; address?: string; phone?: string; email?: string; gender?: string; ethnicity?: string; position?: string };
export const fields: { key: keyof Student; label: string }[] = [
  { key: 'studentCode', label: 'Mã sinh viên' }, { key: 'fullName', label: 'Họ tên' }, { key: 'dateOfBirth', label: 'Ngày sinh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'phone', label: 'Số điện thoại' }, { key: 'email', label: 'Email' }, { key: 'gender', label: 'Giới tính' }, { key: 'ethnicity', label: 'Dân tộc' }, { key: 'position', label: 'Chức vụ' },
];
