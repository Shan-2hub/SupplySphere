"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.allow = allow;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function authenticate(req, res, next) {
    try {
        const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
        if (!token)
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Sign in required" } });
        const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_ACCESS_SECRET);
        const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true, active: true } });
        if (!user?.active)
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Account unavailable" } });
        req.user = { id: user.id, role: user.role };
        next();
    }
    catch {
        return res.status(401).json({ error: { code: "INVALID_TOKEN", message: "Session is invalid or expired" } });
    }
}
function allow(...roles) {
    return (req, res, next) => {
        if (!req.user || (!roles.includes(req.user.role) && req.user.role !== "ADMIN"))
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
        next();
    };
}
