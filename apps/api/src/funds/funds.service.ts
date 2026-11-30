import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Workbook } from 'exceljs';
import { Model, Types } from 'mongoose';
import { ClassesService } from '../classes/classes.service';
import { Student, StudentDocument } from '../schemas/student.schema';
import { Fund, FundDocument } from '../schemas/fund.schema';
import { FundTransaction, FundTransactionDocument, TransactionChange, TransactionSnapshot } from '../schemas/fund-transaction.schema';
import { FundRound, FundRoundDocument } from '../schemas/fund-round.schema';
import { FundPayment, FundPaymentDocument } from '../schemas/fund-payment.schema';
import { UpdateTransactionDto } from './funds.dto';

type Actor = { sub: string; username: string; fullName?: string; role: string };
type TransactionQuery = { from?: string; to?: string; sortBy?: string; direction?: string };
const activeTransaction = { deletedAt: { $exists: false } };
const historyPageSize = 20;

@Injectable()
export class FundsService {
  constructor(
    @InjectModel(Fund.name) private funds: Model<FundDocument>,
    @InjectModel(FundTransaction.name) private transactions: Model<FundTransactionDocument>,
    @InjectModel(FundRound.name) private rounds: Model<FundRoundDocument>,
    @InjectModel(FundPayment.name) private payments: Model<FundPaymentDocument>,
    @InjectModel(Student.name) private students: Model<StudentDocument>,
    private classes: ClassesService,
  ) {}

  async list(classId: string, user: Actor) {
    await this.classes.assertAccess(classId, user);
    return this.funds.find({ classId: new Types.ObjectId(classId) }).sort({ name: 1 }).lean();
  }

  async create(classId: string, name: string, user: Actor) {
    await this.classes.assertAccess(classId, user);
    return this.funds.create({ classId: new Types.ObjectId(classId), name: name.trim(), createdBy: new Types.ObjectId(user.sub) });
  }

  private async assertFund(fundId: string, user: Actor) {
    if (!Types.ObjectId.isValid(fundId)) throw new NotFoundException('Không tìm thấy quỹ.');
    const fund = await this.funds.findById(fundId);
    if (!fund) throw new NotFoundException('Không tìm thấy quỹ.');
    await this.classes.assertAccess(String(fund.classId), user);
    return fund;
  }

  async remove(fundId: string, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    await Promise.all([
      this.transactions.deleteMany({ fundId: fund._id }),
      this.payments.deleteMany({ fundId: fund._id }),
      this.rounds.deleteMany({ fundId: fund._id }),
    ]);
    await fund.deleteOne();
    return { message: 'Đã xóa quỹ và toàn bộ dữ liệu liên quan.' };
  }

  async listTransactions(fundId: string, user: Actor, query: TransactionQuery = {}) {
    const fund = await this.assertFund(fundId, user);
    const filter: Record<string, any> = { fundId: fund._id, ...activeTransaction };
    if (query.from || query.to) {
      const occurredAt: Record<string, Date> = {};
      if (query.from) occurredAt.$gte = this.parseDate(query.from, false);
      if (query.to) occurredAt.$lt = this.parseDate(query.to, true);
      if (query.from && query.to && occurredAt.$gte >= occurredAt.$lt) throw new BadRequestException('Khoảng ngày không hợp lệ.');
      filter.occurredAt = occurredAt;
    }
    const allowedSort = new Set(['occurredAt', 'actorName', 'approverName']);
    const sortBy = allowedSort.has(query.sortBy || '') ? query.sortBy! : 'occurredAt';
    const direction = query.direction === 'asc' ? 1 : -1;
    return this.transactions.find(filter).sort({ [sortBy]: direction, _id: direction }).lean();
  }

  async createTransaction(fundId: string, dto: { type: 'INCOME' | 'EXPENSE'; amount: number; description: string; occurredAt: string }, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    return this.transactions.create({
      fundId: fund._id,
      classId: fund.classId,
      type: dto.type,
      amount: dto.amount,
      description: dto.description.trim(),
      occurredAt: new Date(dto.occurredAt),
      actorId: new Types.ObjectId(user.sub),
      actorName: user.fullName?.trim() || user.username,
      approverName: user.fullName?.trim() || user.username,
    });
  }

  async updateTransaction(fundId: string, transactionId: string, dto: UpdateTransactionDto, user: Actor) {
    const row = await this.getEditableTransaction(fundId, transactionId, dto.revision, user);
    const before = this.snapshot(row);
    const changes = {
      type: dto.type,
      amount: dto.amount,
      description: dto.description.trim(),
      occurredAt: new Date(dto.occurredAt),
    };
    if (before.type === changes.type && before.amount === changes.amount
      && before.description === changes.description && before.occurredAt.getTime() === changes.occurredAt.getTime()) {
      return row;
    }
    const event = this.changeEvent('EDIT', user, before, { ...before, ...changes });
    const updated = await this.transactions.findOneAndUpdate(
      this.transactionVersionFilter(row),
      { $set: changes, $inc: { revision: 1 }, $push: { history: event } },
      { new: true, runValidators: true },
    ).lean();
    if (!updated) throw this.transactionConflict();
    return updated;
  }

  async deleteTransaction(fundId: string, transactionId: string, revision: number, user: Actor) {
    const row = await this.getEditableTransaction(fundId, transactionId, revision, user);
    await this.archiveTransaction(row, user, 'DELETE');
    return { message: 'Đã xóa giao dịch.' };
  }

  async listTransactionHistory(fundId: string, user: Actor, page: number) {
    const fund = await this.assertFund(fundId, user);
    if (!Number.isSafeInteger(page) || page < 1 || page > Math.floor(Number.MAX_SAFE_INTEGER / historyPageSize)) {
      throw new BadRequestException('Số trang không hợp lệ.');
    }
    const items = await this.transactions.aggregate<TransactionChange & { transactionId: Types.ObjectId }>([
      { $match: { fundId: fund._id, 'history.0': { $exists: true } } },
      { $unwind: '$history' },
      { $sort: { 'history.changedAt': -1, 'history._id': -1 } },
      { $skip: (page - 1) * historyPageSize },
      { $limit: historyPageSize + 1 },
      { $replaceRoot: { newRoot: { $mergeObjects: ['$history', { transactionId: '$_id' }] } } },
    ]);
    return { page, hasMore: items.length > historyPageSize, items: items.slice(0, historyPageSize) };
  }

  private async getEditableTransaction(fundId: string, transactionId: string, revision: number, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    if (!Types.ObjectId.isValid(transactionId)) throw new NotFoundException('Không tìm thấy giao dịch.');
    const row = await this.transactions.findOne({ _id: transactionId, fundId: fund._id, ...activeTransaction }).lean();
    if (!row) throw new NotFoundException('Không tìm thấy giao dịch đang hoạt động.');
    if (row.sourcePaymentId) throw new ConflictException('Khoản thu này được quản lý trong tab Đợt đóng quỹ.');
    if ((row.revision ?? 0) !== revision) throw this.transactionConflict();
    return row;
  }

  private transactionVersionFilter(row: FundTransaction & { _id: Types.ObjectId }) {
    return {
      _id: row._id,
      fundId: row.fundId,
      ...activeTransaction,
      sourcePaymentId: row.sourcePaymentId ?? null,
      ...(row.revision == null
        ? { revision: { $exists: false } }
        : { revision: row.revision }),
    };
  }

  private transactionConflict() {
    return new ConflictException('Giao dịch đã thay đổi. Hãy tải lại dữ liệu trước khi tiếp tục.');
  }

  private snapshot(row: FundTransaction): TransactionSnapshot {
    return {
      type: row.type,
      amount: row.amount,
      description: row.description,
      occurredAt: row.occurredAt,
      actorName: row.actorName,
      approverName: row.approverName,
      ...(row.sourcePaymentId ? { sourcePaymentId: row.sourcePaymentId } : {}),
    };
  }

  private changeEvent(action: TransactionChange['action'], user: Actor, before: TransactionSnapshot, after?: TransactionSnapshot): TransactionChange {
    return {
      _id: new Types.ObjectId(),
      action,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(user.sub),
      changedByName: user.fullName?.trim() || user.username,
      before,
      ...(after ? { after } : {}),
    };
  }

  private async archiveTransaction(row: FundTransaction & { _id: Types.ObjectId }, user: Actor, action: 'DELETE' | 'PAYMENT_REOPEN') {
    const event = this.changeEvent(action, user, this.snapshot(row));
    const result = await this.transactions.updateOne(this.transactionVersionFilter(row), {
      $set: { deletedAt: event.changedAt },
      $unset: { sourcePaymentId: 1 },
      $inc: { revision: 1 },
      $push: { history: event },
    });
    if (!result.modifiedCount) throw this.transactionConflict();
  }

  async listRounds(fundId: string, user: Actor): Promise<any[]> {
    const fund = await this.assertFund(fundId, user);
    const rounds = await this.rounds.find({ fundId: fund._id }).sort({ createdAt: -1 }).lean();
    const roundIds = rounds.map(round => round._id);
    const paymentRows = await this.payments.find({ roundId: { $in: roundIds } }).sort({ studentCode: 1 }).lean();
    const grouped = new Map<string, any[]>();
    for (const payment of paymentRows) {
      const key = String(payment.roundId);
      grouped.set(key, [...(grouped.get(key) || []), payment]);
    }
    return rounds.map(round => {
      const payments = grouped.get(String(round._id)) || [];
      return { ...round, payments, paidCount: payments.filter(payment => payment.paid).length, paymentCount: payments.length };
    });
  }

  async createRound(fundId: string, dto: { name: string; amount: number }, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    const students = await this.students.find({ classId: fund.classId }).select('_id studentCode fullName').sort({ studentCode: 1 }).lean();
    const round = await this.rounds.create({ fundId: fund._id, classId: fund.classId, name: dto.name.trim(), amount: dto.amount, createdBy: new Types.ObjectId(user.sub) });
    if (students.length) {
      await this.payments.insertMany(students.map(student => ({
        fundId: fund._id,
        roundId: round._id,
        classId: fund.classId,
        studentId: String(student._id),
        studentName: student.fullName,
        studentCode: student.studentCode,
        amount: dto.amount,
        paid: false,
      })));
    }
    return { ...round.toObject(), payments: students.map(student => ({ studentId: String(student._id), studentCode: student.studentCode, studentName: student.fullName, amount: dto.amount, paid: false })), paidCount: 0, paymentCount: students.length };
  }

  async setPayment(fundId: string, roundId: string, paymentId: string, paid: boolean, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    if (!Types.ObjectId.isValid(roundId) || !Types.ObjectId.isValid(paymentId)) throw new NotFoundException('Không tìm thấy trạng thái đóng quỹ.');
    const round = await this.rounds.findOne({ _id: new Types.ObjectId(roundId), fundId: fund._id });
    if (!round) throw new NotFoundException('Không tìm thấy đợt đóng quỹ.');
    const payment = await this.payments.findById(new Types.ObjectId(paymentId));
    if (!payment || String(payment.roundId) !== String(round._id) || (payment.fundId && String(payment.fundId) !== String(fund._id))) {
      throw new NotFoundException('Không tìm thấy trạng thái đóng quỹ.');
    }
    const sourcePaymentId = payment._id as Types.ObjectId;
    if (paid && !payment.paid) {
      try {
        await this.transactions.create({
          fundId: fund._id,
          classId: fund.classId,
          type: 'INCOME',
          amount: payment.amount,
          description: `${payment.studentName} · ${round.name}`,
          occurredAt: new Date(),
          actorId: new Types.ObjectId(user.sub),
          actorName: user.fullName?.trim() || user.username,
          approverName: user.fullName?.trim() || user.username,
          sourcePaymentId,
        });
      } catch (error: any) {
        if (error?.code !== 11000) throw error;
      }
      payment.paid = true;
      payment.paidAt = new Date();
      await payment.save();
    } else if (!paid && payment.paid) {
      const paymentVersion = { _id: payment._id, paid: true, paidAt: payment.paidAt ?? null };
      const row = await this.transactions.findOne({
        fundId: fund._id,
        sourcePaymentId,
        ...activeTransaction,
      }).lean();
      const conflict = () => new ConflictException('Trạng thái đóng quỹ đã thay đổi. Hãy tải lại dữ liệu.');
      if (row) {
        // Check the payment again after reading the linked transaction to avoid archiving a newer contribution.
        if (!await this.payments.exists(paymentVersion)) throw conflict();
        await this.archiveTransaction(row, user, 'PAYMENT_REOPEN');
      }
      const reopened = await this.payments.findOneAndUpdate(
        paymentVersion,
        { $set: { paid: false }, $unset: { paidAt: 1 } },
        { new: true },
      );
      if (!reopened) throw conflict();
      return reopened;
    }
    return payment;
  }

  async dashboard(fundId: string, user: Actor) {
    const fund = await this.assertFund(fundId, user);
    const transactions = await this.transactions.aggregate([
      { $match: { fundId: fund._id, ...activeTransaction } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    const total = (type: string) => Number(transactions.find(row => row._id === type)?.total || 0);
    const roundTotals = await this.payments.aggregate([
      { $match: { fundId: fund._id } },
      { $group: { _id: null, expected: { $sum: '$amount' }, paid: { $sum: { $cond: ['$paid', '$amount', 0] } }, paidCount: { $sum: { $cond: ['$paid', 1, 0] } }, peopleCount: { $sum: 1 } } },
    ]);
    const round = roundTotals[0] || { expected: 0, paid: 0, paidCount: 0, peopleCount: 0 };
    return {
      income: total('INCOME'),
      expense: total('EXPENSE'),
      balance: total('INCOME') - total('EXPENSE'),
      expectedContributions: Number(round.expected),
      paidContributions: Number(round.paid),
      unpaidContributions: Number(round.expected) - Number(round.paid),
      paidCount: Number(round.paidCount),
      peopleCount: Number(round.peopleCount),
    };
  }

  async exportWorkbook(fundId: string, user: Actor, query: TransactionQuery = {}) {
    const fund = await this.assertFund(fundId, user);
    const [transactions, rounds, dashboard] = await Promise.all([
      this.listTransactions(fundId, user, query),
      this.listRounds(fundId, user),
      this.dashboard(fundId, user),
    ]);
    const workbook = new Workbook();
    workbook.creator = 'FoxLabs';
    workbook.created = new Date();
    const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF176B57' } };
    const addHeader = (sheet: any) => {
      sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      sheet.getRow(1).fill = headerFill;
      sheet.views = [{ state: 'frozen', ySplit: 1 }];
      sheet.autoFilter = { from: 'A1', to: `${sheet.getColumn(sheet.columnCount).letter}1` };
    };

    const ledger = workbook.addWorksheet('Giao dịch');
    ledger.columns = [
      { header: 'Ngày thực hiện', key: 'date', width: 20 },
      { header: 'Loại', key: 'type', width: 14 },
      { header: 'Số tiền', key: 'amount', width: 18 },
      { header: 'Nội dung', key: 'description', width: 38 },
      { header: 'Người thực hiện', key: 'actor', width: 24 },
      { header: 'Người duyệt', key: 'approver', width: 24 },
    ];
    for (const row of transactions as any[]) ledger.addRow({ date: excelVietnamDate(row.occurredAt), type: row.type === 'INCOME' ? 'Thu' : 'Chi', amount: row.amount, description: row.description, actor: row.actorName, approver: row.approverName });
    ledger.getColumn('date').numFmt = 'dd/mm/yyyy hh:mm';
    ledger.getColumn('amount').numFmt = '#,##0';
    addHeader(ledger);

    const dues = workbook.addWorksheet('Đợt đóng quỹ');
    dues.columns = [
      { header: 'Tên đợt', key: 'round', width: 24 },
      { header: 'Mã sinh viên', key: 'code', width: 18 },
      { header: 'Họ tên', key: 'name', width: 28 },
      { header: 'Số tiền', key: 'amount', width: 18 },
      { header: 'Trạng thái', key: 'status', width: 16 },
      { header: 'Ngày đóng', key: 'paidAt', width: 20 },
    ];
    for (const round of rounds as any[]) {
      for (const payment of round.payments) dues.addRow({ round: round.name, code: payment.studentCode, name: payment.studentName, amount: payment.amount, status: payment.paid ? 'Đã đóng' : 'Chưa đóng', paidAt: payment.paidAt ? excelVietnamDate(payment.paidAt) : null });
    }
    dues.getColumn('amount').numFmt = '#,##0';
    dues.getColumn('paidAt').numFmt = 'dd/mm/yyyy hh:mm';
    addHeader(dues);

    const summary = workbook.addWorksheet('Dashboard');
    summary.columns = [{ header: 'Chỉ số', key: 'label', width: 32 }, { header: 'Giá trị', key: 'value', width: 24 }];
    summary.addRows([
      { label: 'Quỹ', value: fund.name },
      { label: 'Tổng thu', value: dashboard.income },
      { label: 'Tổng chi', value: dashboard.expense },
      { label: 'Số dư', value: dashboard.balance },
      { label: 'Tổng cần đóng', value: dashboard.expectedContributions },
      { label: 'Đã đóng', value: dashboard.paidContributions },
      { label: 'Còn cần thu', value: dashboard.unpaidContributions },
      { label: 'Số lượt đã đóng', value: dashboard.paidCount },
      { label: 'Tổng lượt cần đóng', value: dashboard.peopleCount },
    ]);
    for (const row of [2, 3, 4, 5, 6, 7, 8]) summary.getCell(`B${row}`).numFmt = '#,##0';
    addHeader(summary);
    return workbook.xlsx.writeBuffer();
  }

  private parseDate(value: string, exclusiveEnd: boolean) {
    const date = new Date(`${value.slice(0, 10)}T00:00:00.000+07:00`);
    if (Number.isNaN(date.getTime())) throw new BadRequestException('Ngày lọc không hợp lệ.');
    if (exclusiveEnd) date.setUTCDate(date.getUTCDate() + 1);
    return date;
  }
}

function excelVietnamDate(value: Date | string) {
  const date = new Date(value);
  return new Date(date.getTime() + 7 * 60 * 60 * 1000);
}
