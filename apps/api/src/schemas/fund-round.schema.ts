import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FundRoundDocument = HydratedDocument<FundRound>;

@Schema({ timestamps: true, collection: 'fund_rounds' })
export class FundRound {
  @Prop({ type: Types.ObjectId, ref: 'Fund', required: true, index: true }) fundId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ required: true, trim: true, maxlength: 120 }) name: string;
  @Prop({ required: true, min: 0.01 }) amount: number;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) createdBy: Types.ObjectId;
}
export const FundRoundSchema = SchemaFactory.createForClass(FundRound);
