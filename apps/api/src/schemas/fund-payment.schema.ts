import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FundPaymentDocument = HydratedDocument<FundPayment>;

@Schema({ timestamps: true, collection: 'fund_payments' })
export class FundPayment {
  @Prop({ type: Types.ObjectId, ref: 'Fund', required: true, index: true }) fundId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'FundRound', required: true, index: true }) roundId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ required: true }) studentId: string;
  @Prop({ required: true, trim: true, maxlength: 160 }) studentName: string;
  @Prop({ required: true, trim: true, maxlength: 50 }) studentCode: string;
  @Prop({ required: true, min: 0.01 }) amount: number;
  @Prop({ required: true, default: false, index: true }) paid: boolean;
  @Prop() paidAt?: Date;
}
export const FundPaymentSchema = SchemaFactory.createForClass(FundPayment);
FundPaymentSchema.index({ roundId: 1, studentId: 1 }, { unique: true });
