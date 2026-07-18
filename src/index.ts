import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db";
import apiRoutes from "./routes";

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api", apiRoutes);

// Initialize DB Connection
connectDB();

// Start Server
app.listen(port, () => {
  console.log(`Server is running in ${process.env.NODE_ENV || "development"} mode on port ${port}`);
});
