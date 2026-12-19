import { Schema, model } from 'mongoose';

const courseSchema = new Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 12
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  }
});

export default model('Course', courseSchema);
