import mongoose, { Schema, Document } from "mongoose";

export interface ICareerRecommendation extends Document {
  userId: string;
  profile: {
    skills: string[];
    experience: string;
    education: string;
    careerGoal: string;
    interests: string[];
  };
  resumeAnalysisContext?: any;
  recommendations: {
    recommendedCareerPaths: {
      pathTitle: string;
      reasoning: string;
      demandLevel: string;
    }[];
    suitableJobRoles: string[];
    skillsToLearn: string[];
    projectSuggestions: {
      projectTitle: string;
      description: string;
      keyTechStack: string[];
    }[];
    careerRoadmap: {
      stepNumber: number;
      milestone: string;
      timeline: string;
      skillsToFocus: string[];
    }[];
    recommendationReasoning?: string;
    skillGapAnalysis?: string;
    prioritySkills?: string[];
    shortTermGoals?: string[];
    mediumTermGoals?: string[];
    longTermGoals?: string[];
    confidenceScore?: number;
  };
  refinementPreferences?: {
    preferredCareerPath?: string;
    preferredJobRole?: string;
    skillsToLearn?: string[];
    experienceLevel?: string;
    interestArea?: string;
    updatedCareerGoal?: string;
  };
  feedback?: {
    helpful: boolean;
    feedback?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const CareerRecommendationSchema: Schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    profile: {
      skills: { type: [String], required: true },
      experience: { type: String, required: true },
      education: { type: String, required: true },
      careerGoal: { type: String, required: true },
      interests: { type: [String], required: true },
    },
    resumeAnalysisContext: { type: Schema.Types.Mixed },
    recommendations: { type: Schema.Types.Mixed, required: true },
    refinementPreferences: {
      preferredCareerPath: { type: String },
      preferredJobRole: { type: String },
      skillsToLearn: { type: [String] },
      experienceLevel: { type: String },
      interestArea: { type: String },
      updatedCareerGoal: { type: String },
    },
    feedback: {
      helpful: { type: Boolean },
      feedback: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

export const CareerRecommendation = mongoose.model<ICareerRecommendation>(
  "CareerRecommendation",
  CareerRecommendationSchema
);
