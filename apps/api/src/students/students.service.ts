import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Workbook } from 'exceljs';
import { Student, StudentDocument } from '../schemas/student.schema';
import { ClassesService } from '../classes/classes.service';
import { StudentDto } from './student.dto';
import { FIELD_LABELS, STUDENT_FIELDS } from './student-fields';

@Injectable()
export class StudentsService {
  constructor(@InjectModel(Student.name) private students: Model<StudentDocument>, private classes: ClassesService) {}
  private async assert(classId: string, user: any) { return this.classes.assertAccess(classId, user); }
  async list(classId: string, user: any, search = '') {
    await this.assert(classId, user);
    const filter: any = { classId: new Types.ObjectId(classId) };
    if (search.trim()) filter.$or = [{ fullName: { $regex: this.escape(search.trim()), $options: 'i' } }, { studentCode: { $regex: this.escape(search.trim()), $options: 'i' } }];
    const docs = await this.students.find(filter).lean();
    const collator = new Intl.Collator('vi', { sensitivity: 'base' });
    docs.sort((a: any, b: any) => {
      const lastA = a.fullName.trim().split(/\s+/).at(-1) || ''; const lastB = b.fullName.trim().split(/\s+/).at(-1) || '';
      return collator.compare(lastA, lastB) || collator.compare(a.fullName, b.fullName);
    });
    return docs;
  }
  private escape(text: string) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  async create(classId: string, dto: StudentDto, user: any) {
    await this.assert(classId, user);
    try { return await this.students.create({ ...dto, classId: new Types.ObjectId(classId) }); }
    catch (e: any) { if (e.code === 11000) throw new BadRequestException('Mã sinh viên đã tồn tại trong lớp.'); throw e; }
  }
  async update(classId: string, studentId: string, dto: StudentDto, user: any) {
    await this.assert(classId, user);
    try {
      const student = await this.students.findOneAndUpdate({ _id: studentId, classId }, dto, { new: true, runValidators: true });
      if (!student) throw new NotFoundException('Không tìm thấy sinh viên.');
      return student;
    } catch (error: any) {
      if (error?.code === 11000) throw new BadRequestException('Mã sinh viên đã tồn tại trong lớp.');
      throw error;
    }
  }
  async remove(classId: string, studentId: string, user: any) {
    await this.assert(classId, user);
    const result = await this.students.deleteOne({ _id: studentId, classId });
    if (!result.deletedCount) throw new NotFoundException('Không tìm thấy sinh viên.'); return { message: 'Đã xóa sinh viên.' };
  }
  async workbook(classId: string, user: any, template = false, selectedFields: string[] = [...STUDENT_FIELDS]) {
    await this.assert(classId, user);
    const fields = selectedFields.filter(f => (STUDENT_FIELDS as readonly string[]).includes(f));
    const columns = (template ? [...STUDENT_FIELDS] : (fields.length ? fields : [...STUDENT_FIELDS])).map(key => ({ header: FIELD_LABELS[key], key, width: key === 'fullName' ? 28 : 20 }));
    const book = new Workbook(); const sheet = book.addWorksheet('Sinh viên'); sheet.columns = columns;
    if (!template) {
      const students = await this.list(classId, user);
      for (const student of students) sheet.addRow(Object.fromEntries(columns.map(c => [c.key, c.key === 'dateOfBirth' ? new Date((student as any)[c.key]).toLocaleDateString('vi-VN') : (student as any)[c.key] ?? ''])));
    }
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF176B57' } }; sheet.views = [{ state: 'frozen', ySplit: 1 }];
    return book.xlsx.writeBuffer();
  }
  async import(classId: string, file: Express.Multer.File, user: any) {
    await this.assert(classId, user);
    if (!file || file.size > 8 * 1024 * 1024) throw new BadRequestException('Vui lòng chọn file Excel nhỏ hơn 8 MB.');
    const book = new Workbook();
    try { await book.xlsx.load(file.buffer as any); } catch { throw new BadRequestException('Không đọc được file Excel. Hãy dùng mẫu .xlsx của FoxLabs.'); }
    const sheet = book.worksheets[0]; if (!sheet || sheet.rowCount < 2) throw new BadRequestException('File chưa có dữ liệu sinh viên.');
    const headers: Record<string, number> = {};
    sheet.getRow(1).eachCell((cell, col) => { const value = String(cell.value ?? '').trim(); const field = Object.entries(FIELD_LABELS).find(([, label]) => label.toLowerCase() === value.toLowerCase())?.[0]; if (field) headers[field] = col; });
    if (!headers.studentCode || !headers.fullName || !headers.dateOfBirth) throw new BadRequestException('File cần có các cột Mã sinh viên, Họ tên và Ngày sinh.');
    const existing = await this.students.find({ classId: new Types.ObjectId(classId) }).select('studentCode').lean();
    const seen = new Set(existing.map((s: any) => String(s.studentCode).trim().toLowerCase()));
    const records: any[] = []; const errors: { row: number; reason: string }[] = [];
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber); if (!row.hasValues) continue;
      const value = (key: string) => headers[key] ? row.getCell(headers[key]).value : undefined;
      const stringVal = (key: string) => { const v = value(key); return v == null ? '' : String(typeof v === 'object' && 'text' in v ? (v as any).text : v).trim(); };
      const studentCode = stringVal('studentCode'); const fullName = stringVal('fullName');
      const rawDate = value('dateOfBirth'); let date: Date | null = null;
      if (rawDate instanceof Date) date = rawDate;
      else {
        const str = stringVal('dateOfBirth'); const m = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (m) date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])); else if (str) { const parsed = new Date(str); if (!Number.isNaN(parsed.getTime())) date = parsed; }
      }
      const email = stringVal('email'); const gender = stringVal('gender'); const phone = stringVal('phone');
      const address = stringVal('address'); const ethnicity = stringVal('ethnicity'); const position = stringVal('position');
      const reason = !studentCode ? 'Thiếu mã sinh viên' : studentCode.length > 50 ? 'Mã sinh viên quá dài' : !fullName ? 'Thiếu họ tên' : fullName.length > 160 ? 'Họ tên quá dài' : !date || Number.isNaN(date.getTime()) ? 'Ngày sinh không hợp lệ' : seen.has(studentCode.toLowerCase()) ? 'Mã sinh viên đã tồn tại hoặc bị trùng' : email.length > 254 ? 'Email quá dài' : gender.length > 80 ? 'Giới tính quá dài' : phone.length > 30 ? 'Số điện thoại quá dài' : address.length > 250 ? 'Địa chỉ quá dài' : ethnicity.length > 80 ? 'Dân tộc quá dài' : position.length > 80 ? 'Chức vụ quá dài' : '';
      if (reason) { errors.push({ row: rowNumber, reason }); continue; }
      seen.add(studentCode.toLowerCase());
      const record: any = { classId: new Types.ObjectId(classId), studentCode, fullName, dateOfBirth: date };
      for (const key of STUDENT_FIELDS.slice(3)) { const val = stringVal(key); if (val) record[key] = val; }
      records.push(record);
    }
    if (records.length) await this.students.insertMany(records, { ordered: false });
    return { totalRows: records.length + errors.length, imported: records.length, skipped: errors.length, errors };
  }
}
