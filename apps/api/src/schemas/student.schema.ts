import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
export type StudentDocument = HydratedDocument<Student>;

@Schema({ timestamps: true })
export class Student {
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ required: true, trim: true }) studentCode: string;
  @Prop({ required: true, trim: true, maxlength: 160 }) fullName: string;
  @Prop({ required: true }) dateOfBirth: Date;
  @Prop({ trim: true, maxlength: 250 }) address?: string;
  @Prop({ trim: true, maxlength: 30 }) phone?: string;
  @Prop({ trim: true, lowercase: true, maxlength: 254 }) email?: string;
  @Prop({ trim: true, maxlength: 80 }) gender?: string;
  @Prop({ trim: true, maxlength: 80 }) ethnicity?: string;
  @Prop({ trim: true, maxlength: 80 }) position?: string;
}
export const StudentSchema = SchemaFactory.createForClass(Student);
StudentSchema.index({ classId: 1, studentCode: 1 }, { unique: true });
