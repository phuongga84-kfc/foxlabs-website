export type User = { id: string; fullName?: string; username: string; email: string; role: 'ADMIN' | 'BCS' };
export type Classroom = { _id: string; name: string; studentCount: number; memberIds: { _id: string; username: string; email: string; role: 'ADMIN' | 'BCS' }[] };
export type Fund = { _id: string; classId: string; name: string };
export type FundTransactionSnapshot = { type: 'INCOME' | 'EXPENSE'; amount: number; description: string; occurredAt: string; actorName: string; approverName: string; sourcePaymentId?: string };
export type FundTransaction = FundTransactionSnapshot & { _id: string; revision?: number };
export type FundTransactionChange = {
  _id: string;
  transactionId: string;
  action: 'EDIT' | 'DELETE' | 'PAYMENT_REOPEN';
  changedAt: string;
  changedByName: string;
  before: FundTransactionSnapshot;
  after?: FundTransactionSnapshot;
};
export type FundTransactionHistory = { page: number; hasMore: boolean; items: FundTransactionChange[] };
export type FundPayment = { _id: string; studentId: string; studentCode: string; studentName: string; amount: number; paid: boolean; paidAt?: string };
export type FundRound = { _id: string; name: string; amount: number; payments: FundPayment[]; paidCount: number; paymentCount: number };
export type FundDashboard = { income: number; expense: number; balance: number; expectedContributions: number; paidContributions: number; unpaidContributions: number; paidCount: number; peopleCount: number };
export type Student = { _id: string; studentCode: string; fullName: string; dateOfBirth: string; address?: string; phone?: string; email?: string; gender?: string; ethnicity?: string; position?: string };
export const fields: { key: keyof Student; label: string }[] = [
  { key: 'studentCode', label: 'Mã sinh viên' }, { key: 'fullName', label: 'Họ tên' }, { key: 'dateOfBirth', label: 'Ngày sinh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'phone', label: 'Số điện thoại' }, { key: 'email', label: 'Email' }, { key: 'gender', label: 'Giới tính' }, { key: 'ethnicity', label: 'Dân tộc' }, { key: 'position', label: 'Chức vụ' },
];
