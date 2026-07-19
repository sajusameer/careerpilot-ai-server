import mongoose, { Schema, Document } from "mongoose";

export interface ICareerResource extends Document {
  title: string;
  shortDescription: string;
  fullDescription: string;
  category: string;
  experienceLevel: string;
  requiredSkills: string[];
  imageUrl?: string;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CareerResourceSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    shortDescription: { type: String, required: true },
    fullDescription: { type: String, required: true },
    category: { type: String, required: true },
    experienceLevel: { type: String, required: true },
    requiredSkills: { type: [String], required: true },
    imageUrl: { type: String },
    createdBy: { type: String },
  },
  {
    timestamps: true,
  }
);

export const CareerResource = mongoose.model<ICareerResource>(
  "CareerResource",
  CareerResourceSchema
);
