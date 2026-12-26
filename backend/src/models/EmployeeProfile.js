const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    pincode: { type: String, trim: true, maxlength: 10 },
  },
  { _id: false },
);

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    relation: { type: String, trim: true, maxlength: 60 },
    mobile: { type: String, trim: true, maxlength: 15 },
  },
  { _id: false },
);

// Onboarding sections A–K. Sensitive lifestyle/food answers are stored here but
// are NEVER exposed to clients — only admins with audit-logged access.
const employeeProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    // draft | pending | active | rejected | inactive
    status: { type: String, enum: ['draft', 'pending', 'active', 'rejected', 'inactive'], default: 'draft', index: true },
    submittedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNote: { type: String, maxlength: 1000 },

    // Location sharing — only stored while the employee has consented.
    // No background tracking; updated only via explicit employee action.
    locationConsent: { type: Boolean, default: false },
    lastLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },

    // ---- Section A: Basic details & KYC ----
    fullName: { type: String, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say', null], default: null },
    mobileVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    currentAddress: addressSchema,
    permanentAddress: addressSchema,
    emergencyContact: contactSchema,
    heightCm: { type: Number, min: 0, max: 300 },
    weightKg: { type: Number, min: 0, max: 500 },
    identifyingMarks: { type: String, trim: true, maxlength: 500 }, // optional, visible marks
    age: { type: Number, min: 0, max: 120 },
    // Voluntary physical attributes — sensitive, admin-only, never client-facing.
    complexion: { type: String, trim: true, maxlength: 60 },
    hasTattoo: { type: String, enum: ['yes', 'no', null], default: null },
    tattooDetails: { type: String, trim: true, maxlength: 300 },
    hasBirthmark: { type: String, enum: ['yes', 'no', null], default: null },
    birthmarkDetails: { type: String, trim: true, maxlength: 300 },

    // ---- Section B: Bank & payout ----
    bank: {
      accountHolderName: { type: String, trim: true, maxlength: 120 },
      bankName: { type: String, trim: true, maxlength: 120 },
      accountNumber: { type: String, trim: true, maxlength: 30 },
      ifsc: { type: String, trim: true, uppercase: true, maxlength: 15 },
      upiId: { type: String, trim: true, lowercase: true, maxlength: 100 },
    },

    // ---- Section C: Internal categorization (job-relevant only) ----
    categories: [{ type: String, trim: true, maxlength: 60 }],
    profileTags: [{ type: String, trim: true, maxlength: 60 }],
    // Voluntary demographic fields — access-restricted, never used for ranking or client filters.
    religion: { type: String, enum: ['hindu', 'muslim', 'sikh', 'christian', 'jain', 'buddhist', 'other', null], default: null },
    caste: { type: String, trim: true, maxlength: 80 },
    subCaste: { type: String, trim: true, maxlength: 80 },

    // ---- Section E: Skills & qualifications ----
    skills: {
      highestEducation: { type: String, trim: true, maxlength: 120 },
      computerKnowledge: { type: String, enum: ['yes', 'no', null], default: null },
      computerLevel: { type: String, enum: ['basic', 'office', 'travel_booking', null], default: null },
      drivingSkills: { type: String, enum: ['none', 'two_wheeler', 'four_wheeler', 'both', null], default: null },
      hasDrivingLicense: { type: Boolean, default: false },
      firstAid: { type: Boolean, default: false },
      makeoverGrooming: { type: Boolean, default: false },
      personalityEtiquette: { type: Boolean, default: false },
      eventTravelMgmt: { type: Boolean, default: false },
      shoppingAssistance: { type: Boolean, default: false },
      photographyReels: { type: Boolean, default: false },
      customSkills: { type: String, trim: true, maxlength: 500 },
      languages: [{ language: { type: String, trim: true, maxlength: 60 }, fluency: { type: String, enum: ['basic', 'intermediate', 'fluent', 'native'], default: 'basic' } }],
      hobbies: [{ type: String, trim: true, maxlength: 80 }],
    },

    // ---- Section F: Personality & client intro ----
    personality: {
      communicationTags: [{ type: String, trim: true, maxlength: 60 }],
      clientAttitude: [{ type: String, trim: true, maxlength: 60 }],
      clientIntroText: { type: String, trim: true, maxlength: 2000 },
      clientIntroVisible: { type: Boolean, default: false },
    },

    // ---- Section G: Food preferences (sensitive — admin-only) ----
    food: {
      foodType: { type: String, trim: true, maxlength: 60 },
      staplePreference: { type: String, trim: true, maxlength: 120 },
      favouriteDishes: [{ type: String, trim: true, maxlength: 120 }],
      breakfast: { type: String, trim: true, maxlength: 300 },
      lunch: { type: String, trim: true, maxlength: 300 },
      dinner: { type: String, trim: true, maxlength: 300 },
      starters: { type: String, trim: true, maxlength: 300 },
      fastFood: { type: String, trim: true, maxlength: 300 },
      streetFood: { type: String, trim: true, maxlength: 300 },
      desserts: { type: String, trim: true, maxlength: 300 },
      beverages: { type: String, trim: true, maxlength: 300 },
      allergies: { type: String, trim: true, maxlength: 500 },
      foodPrecautions: { type: String, trim: true, maxlength: 500 },
      foodAllergy: { has: { type: Boolean, default: false }, details: { type: String, trim: true, maxlength: 300 } },
      medicineAllergy: { has: { type: Boolean, default: false }, details: { type: String, trim: true, maxlength: 300 } },
      motionSickness: { has: { type: Boolean, default: false }, details: { type: String, trim: true, maxlength: 300 } },
    },

    // ---- Section H: Habits & lifestyle (sensitive — admin-only) ----
    lifestyle: {
      alcohol: { type: String, enum: ['never', 'occasionally', 'regular', 'prefer_not_to_say', null], default: null },
      smoking: { type: String, enum: ['never', 'occasionally', 'regular', 'prefer_not_to_say', null], default: null },
      otherHabits: [{ type: String, enum: ['pan_masala', 'tobacco', 'other'], _id: false }],
      otherDetails: { type: String, trim: true, maxlength: 500 },
    },

    // ---- Section I: Dressing & duty preferences ----
    dressing: [{ type: String, enum: ['western', 'traditional', 'formal_corporate', 'casual', 'modern_trendy', 'outstation_tour'], _id: false }],
    tourAttirePreference: { type: String, trim: true, maxlength: 120 },

    // ---- Section J: Shift, location & training ----
    shifts: [{ type: String, enum: ['day', 'night', 'both', 'flexible'], _id: false }],
    workLocations: [{ type: String, enum: ['delhi_ncr', 'all_india', 'international'], _id: false }],
    internationalTravelReady: { type: Boolean, default: false },
    availabilityConfirmed: { type: Boolean, default: false },
    // Admin-assigned service catalog ids this employee can deliver.
    assignedServices: [{ type: String, trim: true }],
    // Answers to admin-managed custom questions, keyed by question id.
    customAnswers: { type: mongoose.Schema.Types.Mixed, default: {} },
    training: {
      modes: [{ type: String, enum: ['online', 'offline'], _id: false }],
      interviewDate: { type: Date },
      preferredJoiningDate: { type: Date },
    },

    // ---- Section K: English, passport & personality development ----
    englishProficiency: { type: String, enum: ['yes', 'a_little', 'no', null], default: null },
    interestedInEnglishTraining: { type: Boolean, default: false },
    passport: {
      available: { type: Boolean, default: false },
      passportNumber: { type: String, trim: true, maxlength: 20 },
      expiryDate: { type: Date },
      expectedApplicationDate: { type: Date },
      expectedMonthYear: { type: String, trim: true, maxlength: 10 },
      interestedInPassportAssistance: { type: Boolean, default: false },
    },
    interestedInPersonalityClasses: { type: Boolean, default: false },
  },
  { timestamps: true },
);

employeeProfileSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('EmployeeProfile', employeeProfileSchema);
