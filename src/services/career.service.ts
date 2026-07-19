let aiInstance: any = null;

const getAIClient = async (): Promise<any> => {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined in environment variables.");
    }
    const { GoogleGenAI } = await import("@google/genai");
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

// JSON Schema definition for recommendations
const recommendationSchema = {
  type: "OBJECT",
  properties: {
    recommendedCareerPaths: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          pathTitle: { type: "STRING" },
          reasoning: { type: "STRING" },
          demandLevel: { type: "STRING" },
        },
        required: ["pathTitle", "reasoning", "demandLevel"],
      },
    },
    suitableJobRoles: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    skillsToLearn: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    projectSuggestions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          projectTitle: { type: "STRING" },
          description: { type: "STRING" },
          keyTechStack: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["projectTitle", "description", "keyTechStack"],
      },
    },
    careerRoadmap: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          stepNumber: { type: "INTEGER" },
          milestone: { type: "STRING" },
          timeline: { type: "STRING" },
          skillsToFocus: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["stepNumber", "milestone", "timeline", "skillsToFocus"],
      },
    },
    recommendationReasoning: {
      type: "STRING",
      description: "Comprehensive explanation of why these career paths and steps were chosen.",
    },
    skillGapAnalysis: {
      type: "STRING",
      description: "An audit of the candidate's skills against industry standards for the target goal.",
    },
    prioritySkills: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Top 3 priority skills the user must focus on first.",
    },
    shortTermGoals: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Actionable goals for the next 0 to 6 months.",
    },
    mediumTermGoals: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Milestones to achieve within the next 6 to 18 months.",
    },
    longTermGoals: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Visionary targets to hit in 18+ months.",
    },
    confidenceScore: {
      type: "INTEGER",
      description: "A score from 0 to 100 indicating our AI engine's confidence in this career match.",
    },
  },
  required: [
    "recommendedCareerPaths",
    "suitableJobRoles",
    "skillsToLearn",
    "projectSuggestions",
    "careerRoadmap",
    "recommendationReasoning",
    "skillGapAnalysis",
    "prioritySkills",
    "shortTermGoals",
    "mediumTermGoals",
    "longTermGoals",
    "confidenceScore",
  ],
};

// Generate Career Recommendations
export const recommendCareers = async (
  skills: string[],
  experience: string,
  education: string,
  careerGoal: string,
  interests: string[],
  context?: {
    resumeAnalysis?: any;
    previousRecommendations?: any[];
    userFeedback?: any[];
  }
): Promise<any> => {
  const ai = await getAIClient();

  let contextPrompt = "";
  if (context) {
    if (context.resumeAnalysis) {
      contextPrompt += `
--- RESUME ANALYSIS CONTEXT ---
Skills Detected: ${JSON.stringify(context.resumeAnalysis.skillsDetected || context.resumeAnalysis.skills || [])}
Missing Skills Detected: ${JSON.stringify(context.resumeAnalysis.missingSkills || [])}
Strengths Detected: ${JSON.stringify(context.resumeAnalysis.strengths || [])}
Weaknesses Detected: ${JSON.stringify(context.resumeAnalysis.weaknesses || [])}
`;
    }
    if (context.previousRecommendations && context.previousRecommendations.length > 0) {
      contextPrompt += `
--- PREVIOUS RECOMMENDATIONS HISTORY ---
${JSON.stringify(context.previousRecommendations.slice(0, 2))}
`;
    }
    if (context.userFeedback && context.userFeedback.length > 0) {
      contextPrompt += `
--- USER HISTORICAL FEEDBACK ---
${JSON.stringify(context.userFeedback)}
`;
    }
  }

  const prompt = `
You are an expert AI Career Planner and Senior Professional Coach.
Draft personalized career recommendations, job roles, learning criteria, and a developmental roadmap.

User Profile:
- Current Skills: ${skills.join(", ")}
- Professional Experience: ${experience}
- Education: ${education}
- Long-term Target Career Goal: ${careerGoal}
- Personal Interests: ${interests.join(", ")}

${contextPrompt}

Decision-Making Guidelines:
1. Auditing skills: If the user lists skills (e.g. React, JS) but lacks key companion tools (e.g. TypeScript), flag them in 'prioritySkills' and 'skillsToLearn'.
2. Customization: Do not recommend basic starter skills if the user has senior experience. Adjust milestones to fit their experience level and education.
3. Roadmap milestones: Steps must match the career goal and timeline.
`;

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: recommendationSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response received from Gemini AI model.");
  }

  return JSON.parse(text);
};

// Refine Career Recommendations
export const refineRecommendation = async (
  profile: {
    skills: string[];
    experience: string;
    education: string;
    careerGoal: string;
    interests: string[];
  },
  previousRecommendations: any,
  refinementPreferences: {
    preferredCareerPath?: string;
    preferredJobRole?: string;
    skillsToLearn?: string[];
    experienceLevel?: string;
    interestArea?: string;
    updatedCareerGoal?: string;
  },
  userFeedback?: string
): Promise<any> => {
  const ai = await getAIClient();

  const prompt = `
You are an expert AI Career Planner and Senior Professional Coach.
The user wants to REFINE their previous career recommendations based on specific preferences.
Generate an updated, refined, structured career recommendation report.

Original Profile:
- Skills: ${profile.skills.join(", ")}
- Experience: ${profile.experience}
- Education: ${profile.education}
- Stated Career Goal: ${profile.careerGoal}
- Interests: ${profile.interests.join(", ")}

Previous Career Recommendations:
"""
${JSON.stringify(previousRecommendations)}
"""

User Refinement Preferences:
- Preferred Career Path chosen: ${refinementPreferences.preferredCareerPath || "Not Specified"}
- Preferred Job Role chosen: ${refinementPreferences.preferredJobRole || "Not Specified"}
- Additional skills user wants to focus on: ${refinementPreferences.skillsToLearn ? refinementPreferences.skillsToLearn.join(", ") : "Not Specified"}
- Refined Experience Level context: ${refinementPreferences.experienceLevel || "Not Specified"}
- Refined Interest Area: ${refinementPreferences.interestArea || "Not Specified"}
- Updated Career Goal: ${refinementPreferences.updatedCareerGoal || "Not Specified"}

User Direct Feedback Note (if any):
"""
${userFeedback || "None"}
"""

Guidelines:
1. Re-reason over the roadmap milestones. Narrow down focus specifically to their preferred career path and job roles.
2. Incorporate the skills they want to learn into the short-term milestones.
3. Update the project suggestions to match their preferred career path.
`;

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: recommendationSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response received from Gemini AI model.");
  }

  return JSON.parse(text);
};
