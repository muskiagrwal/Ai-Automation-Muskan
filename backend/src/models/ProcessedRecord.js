import mongoose from 'mongoose';

const ProcessedRecordSchema = new mongoose.Schema(
  {
    sourceId: { type: String },
    data: { type: Object, required: true },
    category: { type: String },
    score: { type: Number },
    insights: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const ProcessedRecord = mongoose.model('ProcessedRecord', ProcessedRecordSchema);


