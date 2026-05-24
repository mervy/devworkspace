import mongoose from 'mongoose';

const cardSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  url:         { type: String, default: '' },
  icon:        { type: String, default: '' },
  color:       { type: String, default: '' },
  category:    { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  tags:        [{ type: String }],
  order:       { type: Number, default: 0 },
  isActive:    { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Card', cardSchema);
