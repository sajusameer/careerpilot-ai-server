import { Request, Response } from "express";
import mongoose from "mongoose";

export const getHealth = (req: Request, res: Response): void => {
  const dbStateMap: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  const dbStatus = dbStateMap[mongoose.connection.readyState] || "unknown";

  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    env: process.env.NODE_ENV || "development",
    database: dbStatus,
  });
};
