import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
export type ClassDocument = HydratedDocument<ClassRoom>;

@Schema({ timestamps: true })
export class ClassRoom {
  @Prop({ required: true, trim: true, maxlength: 100 }) name: string;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], required: true, default: [] }) memberIds: Types.ObjectId[];
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) createdBy: Types.ObjectId;
}
export const ClassRoomSchema = SchemaFactory.createForClass(ClassRoom);
