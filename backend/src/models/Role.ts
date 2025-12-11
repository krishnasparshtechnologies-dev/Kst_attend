import mongoose, { Document, Schema } from 'mongoose';
import { IPermission } from './Permission';

export interface IRole extends Document {
  name: string;
  description: string;
  permissions: mongoose.Types.ObjectId[] | IPermission[];
  dashboardRoute: string;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      enum: ['Student', 'Teacher', 'Staff', 'Coordinator', 'Admin'],
    },
    description: {
      type: String,
      required: true,
    },
    permissions: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Permission',
      },
    ],
    dashboardRoute: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

roleSchema.index({ name: 1 });

export const Role = mongoose.model<IRole>('Role', roleSchema);
