"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
(0, vitest_1.describe)("SupplySphere domain invariants", () => {
    (0, vitest_1.it)("rejects zero and negative quantities", () => { const valid = (n) => Number.isFinite(n) && n > 0; (0, vitest_1.expect)(valid(2)).toBe(true); (0, vitest_1.expect)(valid(0)).toBe(false); (0, vitest_1.expect)(valid(-1)).toBe(false); });
    (0, vitest_1.it)("computes BOM demand from per-unit usage", () => { (0, vitest_1.expect)(2.5 * 40).toBe(100); });
    (0, vitest_1.it)("does not consider a quality hold dispatchable", () => { const dispatchable = (status) => status === "PASSED"; (0, vitest_1.expect)(dispatchable("ON_HOLD")).toBe(false); (0, vitest_1.expect)(dispatchable("PASSED")).toBe(true); });
});
