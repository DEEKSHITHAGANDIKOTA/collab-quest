import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMessage extends Document {
  roomId: string;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  kind: 'TEXT' | 'CODE';
  content: string;
  language?: string;
  readBy: Types.ObjectId[];
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    roomId: { type: String, required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['TEXT', 'CODE'], default: 'TEXT' },
    content: { type: String, required: true },
    language: { type: String },
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ roomId: 1, createdAt: -1 });

export const Message = mongoose.model<IMessage>('Message', messageSchema);
