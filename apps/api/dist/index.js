"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const crypto_1 = require("crypto");
const auth_1 = __importDefault(require("./routes/auth"));
const domain_1 = __importDefault(require("./routes/domain"));
const auth_2 = require("./middleware/auth");
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({ origin: true, credentials: true }));
app.use(express_1.default.json({ limit: "1mb" }));
app.use((req, res, next) => { const id = req.header("x-request-id") || (0, crypto_1.randomUUID)(); res.setHeader("x-request-id", id); req.requestId = id; next(); });
app.get("/health", (_q, res) => res.json({ status: "ok", service: "supplysphere-api" }));
app.get("/ready", async (_q, res) => { try {
    const { PrismaClient } = await Promise.resolve().then(() => __importStar(require("@prisma/client")));
    await new PrismaClient().$queryRaw `SELECT 1`;
    res.json({ status: "ready" });
}
catch {
    res.status(503).json({ status: "not_ready" });
} });
app.use("/api/v1/auth", auth_1.default);
app.use("/api/v1", auth_2.authenticate, domain_1.default);
app.use((err, _req, res, _next) => { const status = err.status || (err.name === "ZodError" ? 400 : err.code === "P2002" ? 409 : 500); const message = status === 500 ? "Internal server error" : err.name === "ZodError" ? "Request validation failed" : err.message; res.status(status).json({ error: { code: status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR", message } }); });
app.listen(Number(process.env.API_PORT || 4019), "0.0.0.0", () => console.log("SupplySphere API listening"));
exports.default = app;
