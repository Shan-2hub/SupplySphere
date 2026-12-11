"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const zod_1 = require("zod");
const router = (0, express_1.Router)(), db = new client_1.PrismaClient();
const signup = zod_1.z.object({ name: zod_1.z.string().trim().min(2).max(100), email: zod_1.z.string().email(), password: zod_1.z.string().min(10).max(128) });
const signin = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string().min(1) });
function tokens(user) {
    const accessToken = jsonwebtoken_1.default.sign({ sub: user.id, role: user.role }, process.env.JWT_ACCESS_SECRET, { expiresIn: 900 });
    const refreshToken = crypto_1.default.randomBytes(48).toString("hex");
    return { accessToken, refreshToken };
}
router.post("/signup", async (req, res, next) => {
    try {
        const input = signup.parse(req.body);
        const count = await db.user.count();
        const user = await db.user.create({ data: { name: input.name, email: input.email.toLowerCase(), passwordHash: await bcryptjs_1.default.hash(input.password, 12), role: count === 0 ? "ADMIN" : "PROCUREMENT" } });
        const t = tokens(user);
        await db.refreshToken.create({ data: { userId: user.id, tokenHash: crypto_1.default.createHash("sha256").update(t.refreshToken).digest("hex"), expiresAt: new Date(Date.now() + 30 * 864e5) } });
        res.status(201).json({ data: { user: { id: user.id, name: user.name, email: user.email, role: user.role }, ...t } });
    }
    catch (e) {
        next(e);
    }
});
router.post("/signin", async (req, res, next) => {
    try {
        const input = signin.parse(req.body);
        const user = await db.user.findUnique({ where: { email: input.email.toLowerCase() } });
        if (!user?.active || !(await bcryptjs_1.default.compare(input.password, user.passwordHash)))
            return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } });
        const t = tokens(user);
        await db.refreshToken.create({ data: { userId: user.id, tokenHash: crypto_1.default.createHash("sha256").update(t.refreshToken).digest("hex"), expiresAt: new Date(Date.now() + 30 * 864e5) } });
        res.json({ data: { user: { id: user.id, name: user.name, email: user.email, role: user.role }, ...t } });
    }
    catch (e) {
        next(e);
    }
});
router.post("/refresh", async (req, res) => {
    const raw = req.body?.refreshToken;
    if (typeof raw !== "string")
        return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Refresh token required" } });
    const hash = crypto_1.default.createHash("sha256").update(raw).digest("hex");
    const stored = await db.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.active)
        return res.status(401).json({ error: { code: "INVALID_REFRESH", message: "Refresh token invalid" } });
    await db.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const t = tokens(stored.user);
    await db.refreshToken.create({ data: { userId: stored.userId, tokenHash: crypto_1.default.createHash("sha256").update(t.refreshToken).digest("hex"), expiresAt: new Date(Date.now() + 30 * 864e5) } });
    res.json({ data: t });
});
router.post("/signout", async (req, res) => {
    const raw = req.body?.refreshToken;
    if (typeof raw === "string")
        await db.refreshToken.updateMany({ where: { tokenHash: crypto_1.default.createHash("sha256").update(raw).digest("hex"), revokedAt: null }, data: { revokedAt: new Date() } });
    res.json({ data: { signedOut: true } });
});
exports.default = router;
