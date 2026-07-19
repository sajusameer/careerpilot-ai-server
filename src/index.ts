// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import { connectDB } from "./config/db";
// import { getAuth } from "./config/auth";
// import apiRoutes from "./routes";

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
import express, { Request, Response } from "express"; // 👈 Request, Response import kora hoyeche
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db";
import { getAuth } from "./config/auth";
import apiRoutes from "./routes";

// Load environment variables from .env file
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// 🟢 STEP 1: Render Proxy configuration add kora holo
// Eita Better Auth routes ar middleware er oboshsoi opore thakbe
app.set("trust proxy", true);

// Middleware
const allowedOrigins = ["http://localhost:3000"];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Better Auth routes (must be registered before express.json() to prevent request hanging)
// 🟢 STEP 2: TypeScript compiler check er jonno (req: Request, res: Response) add kora holo
app.all("/api/auth/*splat", async (req: Request, res: Response) => {
  const { toNodeHandler } = await import("better-auth/node");
  const auth = await getAuth();
  toNodeHandler(auth)(req, res);
});

app.use(express.json());

// Routes
app.use("/api", apiRoutes);

// Initialize DB Connection
connectDB();

// Start Server
app.listen(port, () => {
  console.log(`Server is running in ${process.env.NODE_ENV || "development"} mode on port ${port}`);
});
