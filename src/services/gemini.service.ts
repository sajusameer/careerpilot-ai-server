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

export interface ResumeAnalysisInput {
  text?: string;
  file?: {
    data: string; // Base64 data
    mimeType: string;
  };
}

export const analyzeResume = async (input: ResumeAnalysisInput): Promise<any> => {
  const ai = await getAIClient();

  const prompt = `
You are an expert ATS (Applicant Tracking System) parser and senior career consultant.
Analyze the provided resume document. Evaluate its ATS compatibility, extract technical and soft skills, identify gaps, analyze experience and education formatting/content quality, and suggest matching career directions with concrete action steps.

Also, perform document parsing to extract the complete plain text content of this resume under the 'extractedText' field.
`;

  let contents: any[];
  if (input.file) {
    contents = [
      {
        inlineData: {
          data: input.file.data,
          mimeType: input.file.mimeType,
        },
      },
      prompt,
    ];
  } else if (input.text) {
    contents = [
      `
${prompt}

Resume Text Content:
"""
${input.text}
"""
`,
    ];
  } else {
    throw new Error("Invalid resume analyzer input: text or file is required.");
  }

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          overallScore: {
            type: "INTEGER",
            description: "A score from 0 to 100 evaluating the resume's overall ATS readiness and depth.",
          },
          professionalSummary: {
            type: "STRING",
            description: "A brief, professional profile summary highlighting the candidate's core identity.",
          },
          strengths: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Key strengths and notable highlights found in the candidate's background.",
          },
          weaknesses: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Areas where the resume is weak, lacks metrics, or needs explanation.",
          },
          skillsDetected: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Unified list of all technical, domain, and soft skills parsed from the resume text.",
          },
          technicalSkills: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Programming languages, cloud providers, frameworks, and hard tools detected.",
          },
          softSkills: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Interpersonal attributes, communication skills, leadership, and collaboration traits detected.",
          },
          experienceAnalysis: {
            type: "STRING",
            description: "Detailed critique of the candidate's professional experience sections, identifying structure and impact metric gaps.",
          },
          educationAnalysis: {
            type: "STRING",
            description: "Detailed critique of the education section, credentials, or certifications.",
          },
          missingSkills: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Crucial industry keywords or standard skills expected for their profile that are missing.",
          },
          skillGapAnalysis: {
            type: "STRING",
            description: "Analysis of the gap between the candidate's current skillset and standard market requirements.",
          },
          atsCompatibility: {
            type: "STRING",
            description: "A summary evaluation of the resume's compatibility with automated parsers (e.g. good formatting, file parser friendly).",
          },
          atsIssues: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "List of specific ATS layout or structural issues found (e.g. complex tables, non-standard headings, missing contact details).",
          },
          improvementSuggestions: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Actionable, concrete suggestions to improve formatting, phrasing, and metrics inclusion.",
          },
          recommendedCareerPaths: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "High-potential industry career tracks suitable for the candidate.",
          },
          suitableJobRoles: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Specific target job titles or roles the candidate is qualified to apply for.",
          },
          personalizedActionPlan: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Step-by-step checklist of immediate next actions the candidate should take to boost their profile.",
          },
          extractedText: {
            type: "STRING",
            description: "The complete plain text content parsed from the resume file/document.",
          },
        },
        required: [
          "overallScore",
          "professionalSummary",
          "strengths",
          "weaknesses",
          "skillsDetected",
          "technicalSkills",
          "softSkills",
          "experienceAnalysis",
          "educationAnalysis",
          "missingSkills",
          "skillGapAnalysis",
          "atsCompatibility",
          "atsIssues",
          "improvementSuggestions",
          "recommendedCareerPaths",
          "suitableJobRoles",
          "personalizedActionPlan",
          "extractedText",
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response received from Gemini AI model.");
  }

  return JSON.parse(text);
};
