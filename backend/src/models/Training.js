const mongoose = require('mongoose');

// Company-provided training program created by admin.
const trainingProgramSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 4000 },
    language: { type: String, enum: ['en', 'hi'], default: 'en' },
    mode: { type: String, enum: ['online', 'offline'], default: 'online' },
    trainerName: { type: String, trim: true, maxlength: 120 },
    schedule: { type: String, trim: true, maxlength: 200 }, // free text e.g. "Mon/Wed 10am"
    durationMin: { type: Number, min: 0 },
    meetingLink: { type: String, trim: true, maxlength: 500 },
    location: { type: String, trim: true, maxlength: 300 },
    mandatoryForActivation: { type: Boolean, default: false },
    issueCertificate: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

const lessonSchema = new mongoose.Schema(
  {
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'TrainingProgram', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    type: { type: String, enum: ['video', 'pdf', 'audio', 'text', 'quiz', 'acknowledgement'], required: true },
    order: { type: Number, default: 0 },
    content: { type: String, maxlength: 8000 }, // written instructions / quiz JSON
    fileName: { type: String },
    originalName: { type: String, trim: true, maxlength: 200 },
    mimeType: { type: String, maxlength: 100 },
    sizeBytes: { type: Number },
  },
  { timestamps: true },
);

const trainingAssignmentSchema = new mongoose.Schema(
  {
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'TrainingProgram', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['assigned', 'in_progress', 'assessment_pending', 'completed', 'failed'], default: 'assigned', index: true },
    completedLessonIds: [{ type: mongoose.Schema.Types.ObjectId }],
    quizScore: { type: Number },
    certificateIssued: { type: Boolean, default: false },
    completedAt: { type: Date },
    // offline attendance
    attendance: { type: String, enum: ['present', 'absent', null], default: null },
  },
  { timestamps: true },
);
trainingAssignmentSchema.index({ program: 1, user: 1 }, { unique: true });

module.exports = {
  TrainingProgram: mongoose.model('TrainingProgram', trainingProgramSchema),
  TrainingLesson: mongoose.model('TrainingLesson', lessonSchema),
  TrainingAssignment: mongoose.model('TrainingAssignment', trainingAssignmentSchema),
};
