"use strict";
// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import { connectDB } from "./config/db";
// import { getAuth } from "./config/auth";
// import apiRoutes from "./routes";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// // Load environment variables from .env file
// dotenv.config();
// const app = express();
// const port = process.env.PORT || 5000;
// // Middleware
// const allowedOrigins = ["http://localhost:3000"];
// if (process.env.FRONTEND_URL) {
//   allowedOrigins.push(process.env.FRONTEND_URL);
// }
// app.use(
//   cors({
//     origin: allowedOrigins,
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   })
// );
// // Better Auth routes (must be registered before express.json() to prevent request hanging)
// app.all("/api/auth/*splat", async (req, res) => {
//   const { toNodeHandler } = await import("better-auth/node");
//   const auth = await getAuth();
//   toNodeHandler(auth)(req, res);
// });
// app.use(express.json());
// // Routes
// app.use("/api", apiRoutes);
// // Initialize DB Connection
// connectDB();
// // Start Server
// app.listen(port, () => {
//   console.log(`Server is running in ${process.env.NODE_ENV || "development"} mode on port ${port}`);
// });  
const express_1 = __importDefault(require("express")); // 👈 Request, Response import kora hoyeche
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const auth_1 = require("./config/auth");
const routes_1 = __importDefault(require("./routes"));
// Load environment variables from .env file
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
// 🟢 STEP 1: Render Proxy configuration add kora holo
// Eita Better Auth routes ar middleware er oboshsoi opore thakbe
app.set("trust proxy", true);
// Middleware
const allowedOrigins = ["http://localhost:3000"];
if (process.env.FRONTEND_URL) {
    allowedOrigins.push(process.env.FRONTEND_URL);
}
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
// Better Auth routes (must be registered before express.json() to prevent request hanging)
// 🟢 STEP 2: TypeScript compiler check er jonno (req: Request, res: Response) add kora holo
app.all("/api/auth/*splat", async (req, res) => {
    const { toNodeHandler } = await import("better-auth/node");
    const auth = await (0, auth_1.getAuth)();
    toNodeHandler(auth)(req, res);
});
app.use(express_1.default.json());
// Routes
app.use("/api", routes_1.default);
// Initialize DB Connection
(0, db_1.connectDB)();
// Start Server
app.listen(port, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || "development"} mode on port ${port}`);
});
