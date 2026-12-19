import mongoose from 'mongoose';
import { CATEGORIES, LEVELS } from '../utils/skillOptions.js';

const skillSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 100,
  },
  category: {
    type: String,
    required: true,
    enum: CATEGORIES,
  },
  level: {
    type: String,
    required: true,
    enum: LEVELS,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 20,
    maxlength: 2000,
  },
  archivedAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

skillSchema.index({ title: 'text', description: 'text' });
skillSchema.index({ archivedAt: 1, createdAt: -1, _id: -1 });
skillSchema.index({ archivedAt: 1, category: 1, createdAt: -1 });
skillSchema.index({ archivedAt: 1, level: 1, createdAt: -1 });
skillSchema.index({ userId: 1, archivedAt: 1, createdAt: -1 });

skillSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    ret.userId = ret.userId?._id?.toString() ?? ret.userId?.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('Skill', skillSchema);
