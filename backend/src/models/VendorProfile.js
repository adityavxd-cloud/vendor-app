const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    fileName: { type: String, default: '' },
    referenceId: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  },
  { _id: false },
);

const coordinatesSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { _id: false },
);

const serviceAreaSchema = new mongoose.Schema(
  {
    label: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    locality: { type: String, default: '' },
    pincode: { type: String, default: '' },
    country: { type: String, default: 'India' },
    coordinates: { type: coordinatesSchema, default: null },
    source: { type: String, enum: ['gps', 'manual', 'search'], default: 'manual' },
    radiusKm: { type: Number, default: 5, min: 1, max: 200 },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true },
);

const vendorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, default: '' },
    dateOfBirth: { type: String, default: '' },
    mobileNumber: { type: String, default: '' },
    emailAddress: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    houseNumber: { type: String, default: '' },
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    panNumber: { type: String, default: '' },
    panDocument: { type: documentSchema, default: null },
    aadhaarNumber: { type: String, default: '' },
    aadhaarDocument: { type: documentSchema, default: null },
    accountHolderName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    ifscCode: { type: String, default: '' },
    bankName: { type: String, default: '' },
    workExperience: { type: String, default: '' },
    skills: { type: [String], default: [] },
    previousWorkDetails: { type: String, default: '' },
    professionalDescription: { type: String, default: '' },
    services: { type: [String], default: [] },
    serviceAreas: { type: [serviceAreaSchema], default: [] },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    isOnline: { type: Boolean, default: false },
    locationConsent: { type: Boolean, default: false },
    lastLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('VendorProfile', vendorProfileSchema);
