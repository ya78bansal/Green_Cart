import mongoose, { Schema } from 'mongoose';

export interface IWithdrawalRequest {
  farmer: mongoose.Types.ObjectId;
  farmerName?: string;
  amount: number;
  upiId?: string;
  accountNumber?: string;
  ifscCode?: string;
  status: 'pending' | 'paid' | 'rejected';
  paidAt?: Date;
  rejectedReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const withdrawalRequestSchema = new Schema<IWithdrawalRequest>({
  farmer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farmerName: { type: String },
  amount: { type: Number, required: true },
  upiId: { type: String },
  accountNumber: { type: String },
  ifscCode: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'paid', 'rejected'],
    default: 'pending'
  },
  paidAt: { type: Date },
  rejectedReason: { type: String }
}, { timestamps: true });

export const WithdrawalRequest = mongoose.model<IWithdrawalRequest>('WithdrawalRequest', withdrawalRequestSchema);
