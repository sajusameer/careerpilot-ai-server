import { Router, Request, Response } from "express";

const router = Router();

router.get("/gemini-test", async (req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "GEMINI_API_KEY is not defined in environment variables." });
      return;
    }

    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: "Hello, this is a connection test from CareerPilot AI backend. Please reply with a short confirmation message.",
    });

    res.json({
      success: true,
      text: response.text || "No response text received",
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || "An error occurred during Gemini API call",
    });
  }
});

export default router;
