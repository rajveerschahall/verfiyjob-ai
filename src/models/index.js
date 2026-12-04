const mongoose = require("mongoose");

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["student", "company", "admin"], required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const studentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    headline: { type: String, default: "", maxlength: 160 },
    phone: { type: String, default: "", maxlength: 32 },
    location: { type: String, default: "", maxlength: 100 },
    linkedin: { type: String, default: "", maxlength: 200 },
    github: { type: String, default: "", maxlength: 200 },
    portfolio: { type: String, default: "", maxlength: 200 },
    summary: { type: String, default: "", maxlength: 800 },
    education: [
      {
        degree: String,
        institution: String,
        year: String,
        grade: String,
      },
    ],
    skills: [{ type: String, lowercase: true, trim: true }],
    softSkills: [{ type: String, lowercase: true, trim: true }],
    experience: [
      {
        title: String,
        company: String,
        duration: String,
        highlights: [String],
      },
    ],
    projects: [
      {
        name: String,
        techStack: [String],
        description: String,
      },
    ],
    totalYearsExperience: { type: Number, default: 0, min: 0, max: 50 },
    savedJobs: [{ type: Schema.Types.ObjectId, ref: "Job" }],
    latestResumeId: { type: Schema.Types.ObjectId, ref: "Resume", default: null },
  },
  { timestamps: true }
);

const companyProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    tagline: { type: String, default: "", maxlength: 180 },
    description: { type: String, default: "", maxlength: 1200 },
    industry: { type: String, default: "Technology", maxlength: 80 },
    size: { type: String, default: "50-200 employees", maxlength: 60 },
    location: { type: String, default: "Bengaluru", maxlength: 80 },
    website: { type: String, default: "", maxlength: 200 },
    brandColor: { type: String, default: "#0f766e" },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const resumeSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, default: "application/octet-stream" },
    fileSize: { type: Number, default: 0 },
    rawText: { type: String, required: true },
    extractedData: { type: Schema.Types.Mixed, required: true },
    resumeScore: { type: Number, required: true, min: 0, max: 100 },
    scoreBreakdown: { type: Schema.Types.Mixed, default: {} },
    strengths: [String],
    suggestions: [String],
  },
  { timestamps: true }
);

const jobSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "CompanyProfile", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 3000 },
    location: { type: String, required: true, trim: true, maxlength: 80 },
    workMode: { type: String, enum: ["Remote", "Hybrid", "On-site"], default: "Hybrid" },
    jobType: { type: String, enum: ["Full-time", "Part-time", "Internship"], default: "Full-time" },
    experienceLevel: {
      type: String,
      enum: ["Internship", "Entry-level", "Mid-level", "Senior"],
      default: "Entry-level",
    },
    salaryMin: { type: Number, default: 600000, min: 0 },
    salaryMax: { type: Number, default: 1200000, min: 0 },
    salaryDisplay: { type: String, default: "₹6L – ₹12L" },
    skills: [{ type: String, lowercase: true, trim: true }],
    status: { type: String, enum: ["active", "closed", "flagged"], default: "active" },
    jobFairId: { type: Schema.Types.ObjectId, ref: "JobFair", default: null },
  },
  { timestamps: true }
);

const applicationSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: "CompanyProfile", required: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resumeId: { type: Schema.Types.ObjectId, ref: "Resume", default: null },
    coverNote: { type: String, default: "", maxlength: 1200 },
    matchPercent: { type: Number, default: 0, min: 0, max: 100 },
    matchedSkills: [String],
    missingSkills: [String],
    matchReasons: [String],
    status: {
      type: String,
      enum: ["applied", "reviewing", "shortlisted", "interview_scheduled", "offered", "rejected"],
      default: "applied",
    },
    recruiterNotes: { type: String, default: "", maxlength: 800 },
  },
  { timestamps: true }
);
applicationSchema.index({ jobId: 1, studentId: 1 }, { unique: true });

const jobFairSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    theme: { type: String, default: "Technology & Product", maxlength: 120 },
    description: { type: String, required: true, maxlength: 1500 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["upcoming", "live", "completed"], default: "upcoming" },
    schedule: [
      {
        time: String,
        title: String,
        speaker: String,
        track: String,
      },
    ],
  },
  { timestamps: true }
);

const fairRegistrationSchema = new Schema(
  {
    jobFairId: { type: Schema.Types.ObjectId, ref: "JobFair", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["student", "company"], required: true },
    companyId: { type: Schema.Types.ObjectId, ref: "CompanyProfile", default: null },
    boothCode: { type: String, default: "" },
    boothTagline: { type: String, default: "" },
  },
  { timestamps: true }
);
fairRegistrationSchema.index({ jobFairId: 1, userId: 1 }, { unique: true });

const interviewSchema = new Schema(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", default: null },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    companyId: { type: Schema.Types.ObjectId, ref: "CompanyProfile", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobFairId: { type: Schema.Types.ObjectId, ref: "JobFair", default: null },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 30, min: 15, max: 120 },
    meetingLink: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 600 },
    status: { type: String, enum: ["scheduled", "completed", "cancelled"], default: "scheduled" },
  },
  { timestamps: true }
);

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    type: { type: String, enum: ["info", "success", "warning", "interview"], default: "info" },
    read: { type: Boolean, default: false },
    link: { type: String, default: "" },
  },
  { timestamps: true }
);

const reportSchema = new Schema(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["job", "company", "user"], required: true },
    targetId: { type: String, required: true },
    targetLabel: { type: String, default: "" },
    reason: { type: String, required: true, maxlength: 600 },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
    adminNote: { type: String, default: "", maxlength: 400 },
  },
  { timestamps: true }
);

const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 100 },
    email: { type: String, required: true, maxlength: 120 },
    subject: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 1500 },
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.model("User", userSchema),
  StudentProfile: mongoose.model("StudentProfile", studentProfileSchema),
  CompanyProfile: mongoose.model("CompanyProfile", companyProfileSchema),
  Resume: mongoose.model("Resume", resumeSchema),
  Job: mongoose.model("Job", jobSchema),
  Application: mongoose.model("Application", applicationSchema),
  JobFair: mongoose.model("JobFair", jobFairSchema),
  FairRegistration: mongoose.model("FairRegistration", fairRegistrationSchema),
  Interview: mongoose.model("Interview", interviewSchema),
  Notification: mongoose.model("Notification", notificationSchema),
  Report: mongoose.model("Report", reportSchema),
  ContactMessage: mongoose.model("ContactMessage", contactMessageSchema),
};
