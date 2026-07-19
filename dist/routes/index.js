"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const health_routes_1 = __importDefault(require("./health.routes"));
const gemini_test_routes_1 = __importDefault(require("./gemini-test.routes"));
const resume_routes_1 = __importDefault(require("./resume.routes"));
const career_routes_1 = __importDefault(require("./career.routes"));
const resource_routes_1 = __importDefault(require("./resource.routes"));
const router = (0, express_1.Router)();
// Register sub-routers
router.use("/", health_routes_1.default);
router.use("/", gemini_test_routes_1.default);
router.use("/resume", resume_routes_1.default);
router.use("/career", career_routes_1.default);
router.use("/resources", resource_routes_1.default);
exports.default = router;
