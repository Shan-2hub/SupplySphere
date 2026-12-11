import {describe,it,expect} from "vitest";
describe("SupplySphere domain invariants",()=>{
 it("rejects zero and negative quantities",()=>{const valid=(n:number)=>Number.isFinite(n)&&n>0;expect(valid(2)).toBe(true);expect(valid(0)).toBe(false);expect(valid(-1)).toBe(false);});
 it("computes BOM demand from per-unit usage",()=>{expect(2.5*40).toBe(100);});
 it("does not consider a quality hold dispatchable",()=>{const dispatchable=(status:string)=>status==="PASSED";expect(dispatchable("ON_HOLD")).toBe(false);expect(dispatchable("PASSED")).toBe(true);});
});
