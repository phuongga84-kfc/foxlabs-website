import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FundDocument = HydratedDocument<Fund>;

@Schema({ timestamps: true, collection: 'funds' })
export class Fund {
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ required: true, trim: true, maxlength: 100 }) name: string;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) createdBy: Types.ObjectId;
}
export const FundSchema = SchemaFactory.createForClass(Fund);
FundSchema.index({ classId: 1, name: 1 });
