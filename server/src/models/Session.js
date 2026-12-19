import { Schema, model } from 'mongoose';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const sessionSchema = new Schema(
  {
    courseCode: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true, maxlength: 80 },
    date: { type: String, required: true, match: DATE_RE },
    start: { type: String, required: true, match: TIME_RE },
    end: { type: String, required: true, match: TIME_RE },
    capacity: {
      type: Number,
      required: true,
      min: 2,
      max: 12,
      validate: {
        validator: Number.isInteger,
        message: 'Capacity must be a whole number.'
      }
    },
    location: { type: String, required: true, trim: true, maxlength: 60 },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    attendees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    waitlist: [{ type: Schema.Types.ObjectId, ref: 'User' }]
  },
  { timestamps: true }
);

sessionSchema.index({ date: 1, start: 1 });
sessionSchema.index({ attendees: 1, date: 1 });

export default model('Session', sessionSchema);
