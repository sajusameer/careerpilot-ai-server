"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHealth = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const getHealth = (req, res) => {
    const dbStateMap = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };
    const dbStatus = dbStateMap[mongoose_1.default.connection.readyState] || "unknown";
    res.status(200).json({
        status: "OK",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        env: process.env.NODE_ENV || "development",
        database: dbStatus,
    });
};
exports.getHealth = getHealth;
