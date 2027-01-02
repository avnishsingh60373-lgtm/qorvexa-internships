const mongoose = require('mongoose');

const CATEGORIES = [
  'Web Dev',
  'Python',
  'Java',
  'C/DSA',
  'Data Science',
  'ML',
  'Flutter',
  'Android',
  'AWS/Cloud',
  'Cyber Security',
  'UI/UX',
  'Digital Marketing',
];

const phaseDefinitionSchema = new mongoose.Schema(
  {
    phaseNumber: { type: Number, required: true, enum: [1, 2, 3] },
    title: { type: String, required: true, trim: true },
    question: { type: String, default: '', trim: true },
    taskDescription: { type: String, required: true, trim: true },
    deliverables: { type: String, required: true, trim: true },
    youtubeUrlHindi: { type: String, default: '', trim: true },
    youtubeUrlEnglish: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const internshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    previousSlugs: { type: [String], default: [], index: true },
    category: { type: String, required: true, enum: CATEGORIES },
    description: { type: String, required: true, trim: true },
    duration: { type: String, default: '4 Weeks', trim: true },
    level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    feeInr: { type: Number, default: null, min: 0 },
    phases: {
      type: [phaseDefinitionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: 'Every internship must have exactly 3 project phases.',
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

internshipSchema.index({ title: 'text', description: 'text', category: 1 });
internshipSchema.index({ isActive: 1, category: 1, title: 1 });
internshipSchema.index({ isActive: 1, level: 1, category: 1 });

const Internship = mongoose.model('Internship', internshipSchema);
Internship.CATEGORIES = CATEGORIES;

module.exports = Internship;
