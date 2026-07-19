"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const auth_1 = require("./config/auth");
const routes_1 = __importDefault(require("./routes"));
// Load environment variables from .env file
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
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
