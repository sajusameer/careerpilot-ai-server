"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/careerpilot";
        mongoose_1.default.connection.on("connected", () => {
            console.log("MongoDB connected successfully");
        });
        mongoose_1.default.connection.on("error", (err) => {
            console.error(`MongoDB connection error: ${err}`);
        });
        mongoose_1.default.connection.on("disconnected", () => {
            console.log("MongoDB disconnected");
        });
        await mongoose_1.default.connect(mongoURI);
    }
    catch (error) {
        console.error("Failed to connect to MongoDB:", error);
        if (process.env.NODE_ENV === "production") {
            process.exit(1);
        }
    }
};
exports.connectDB = connectDB;
