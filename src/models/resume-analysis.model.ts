import mongoose, { Schema, Document } from "mongoose";

export interface IResumeAnalysis extends Document {
  userId: string;
  inputType: "text" | "pdf" | "image" | "url";
  originalFileName?: string;
  sourceUrl?: string;
  resumeText?: string;
  analysis: {
    overallScore: number;
    professionalSummary: string;
    strengths: string[];
    weaknesses: string[];
    skillsDetected: string[];
    technicalSkills: string[];
    softSkills: string[];
    experienceAnalysis: string;
    educationAnalysis: string;
    missingSkills: string[];
    skillGapAnalysis: string;
    atsCompatibility: string;
    atsIssues: string[];
    improvementSuggestions: string[];
    recommendedCareerPaths: string[];
    suitableJobRoles: string[];
    personalizedActionPlan: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const ResumeAnalysisSchema: Schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    inputType: {
      type: String,
      enum: ["text", "pdf", "image", "url"],
      required: true,
      default: "text",
    },
    originalFileName: { type: String },
    sourceUrl: { type: String },
    resumeText: { type: String },
    analysis: { type: Schema.Types.Mixed, required: true },
  },
  {
    timestamps: true,
  }
);

export const ResumeAnalysis = mongoose.model<IResumeAnalysis>(
  "ResumeAnalysis",
  ResumeAnalysisSchema
);
