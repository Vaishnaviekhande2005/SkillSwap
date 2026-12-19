import mongoose from 'mongoose';

const exchangeRequestSchema = new mongoose.Schema({
  skillId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Skill',
    required: true,
    index: true,
  },
  fromUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  toUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 1000,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending',
  },
  resolutionReason: {
    type: String,
    enum: ['skill_archived'],
    default: null,
  },
}, { timestamps: true });

exchangeRequestSchema.index(
  { skillId: 1, fromUserId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
exchangeRequestSchema.index({ toUserId: 1, createdAt: -1 });
exchangeRequestSchema.index({ fromUserId: 1, createdAt: -1 });
exchangeRequestSchema.index({ createdAt: -1, _id: -1 });
exchangeRequestSchema.index({ status: 1, createdAt: -1, _id: -1 });

exchangeRequestSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    for (const field of ['skillId', 'fromUserId', 'toUserId']) {
      const value = ret[field];
      ret[field] = value?._id?.toString() ?? value?.toString();
    }
    delete ret._id;
    delete ret.__v;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('ExchangeRequest', exchangeRequestSchema);
