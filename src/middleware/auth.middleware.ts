import { Request, Response, NextFunction } from "express";
import { getAuth } from "../config/auth";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name?: string;
      };
    }
  }
}

export type AuthenticatedRequest = Request;

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = await getAuth();
    const sessionData = await auth.api.getSession({
      headers: req.headers,
    });

    if (!sessionData || !sessionData.session || !sessionData.user) {
      res.status(401).json({ success: false, error: "Unauthorized: Session not found" });
      return;
    }

    req.user = sessionData.user;
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(500).json({ success: false, error: "Authentication check failed" });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = await getAuth();
    const sessionData = await auth.api.getSession({
      headers: req.headers,
    });

    if (sessionData && sessionData.session && sessionData.user) {
      req.user = sessionData.user;
    }
    next();
  } catch (err) {
    next();
  }
};
