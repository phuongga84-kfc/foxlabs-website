import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FundTransactionDocument = HydratedDocument<FundTransaction>;
export type FundTransactionType = 'INCOME' | 'EXPENSE';
export type FundTransactionActorSource = 'WEBSITE' | 'FOXAI';

@Schema({ timestamps: true, collection: 'fund_transactions' })
export class FundTransaction {
  @Prop({ type: Types.ObjectId, ref: 'Fund', required: true, index: true }) fundId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ required: true, enum: ['INCOME', 'EXPENSE'] }) type: FundTransactionType;
  @Prop({ required: true, min: 0.01 }) amount: number;
  @Prop({ required: true, trim: true, maxlength: 250 }) description: string;
  @Prop({ required: true, index: true }) occurredAt: Date;
  // FoxAI authors are Discord accounts and do not have website User ObjectIds.
  @Prop({ type: Types.ObjectId, ref: 'User' }) actorId?: Types.ObjectId;
  @Prop({ required: true, trim: true, maxlength: 160 }) actorName: string;
  @Prop({ required: true, trim: true, maxlength: 160 }) approverName: string;
  @Prop({ required: true, enum: ['WEBSITE', 'FOXAI'], default: 'WEBSITE' }) actorSource: FundTransactionActorSource;
  @Prop({ trim: true, maxlength: 32 }) externalActorId?: string;
  @Prop({ type: Types.ObjectId, ref: 'FundPayment' }) sourcePaymentId?: Types.ObjectId;
}
export const FundTransactionSchema = SchemaFactory.createForClass(FundTransaction);
FundTransactionSchema.index({ sourcePaymentId: 1 }, { unique: true, sparse: true });
FundTransactionSchema.index({ fundId: 1, occurredAt: -1 });
