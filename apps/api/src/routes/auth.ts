import {Router} from "express";
import {PrismaClient,Role} from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import {z} from "zod";
const router=Router(), db=new PrismaClient();
const signup=z.object({name:z.string().trim().min(2).max(100),email:z.string().email(),password:z.string().min(10).max(128)});
const signin=z.object({email:z.string().email(),password:z.string().min(1)});
function tokens(user:{id:string;role:Role}){
  const accessToken = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_ACCESS_SECRET!, { expiresIn: 900 });
 const refreshToken=crypto.randomBytes(48).toString("hex");
 return {accessToken,refreshToken};
}
router.post("/signup",async(req,res,next)=>{
 try{
  const input=signup.parse(req.body);
  const count=await db.user.count();
  const user=await db.user.create({data:{name:input.name,email:input.email.toLowerCase(),passwordHash:await bcrypt.hash(input.password,12),role:count===0?"ADMIN": "PROCUREMENT"}});
  const t=tokens(user);
  await db.refreshToken.create({data:{userId:user.id,tokenHash:crypto.createHash("sha256").update(t.refreshToken).digest("hex"),expiresAt:new Date(Date.now()+30*864e5)}});
  res.status(201).json({data:{user:{id:user.id,name:user.name,email:user.email,role:user.role},...t}});
 }catch(e){next(e);}
});
router.post("/signin",async(req,res,next)=>{
 try{
  const input=signin.parse(req.body);
  const user=await db.user.findUnique({where:{email:input.email.toLowerCase()}});
  if(!user?.active || !(await bcrypt.compare(input.password,user.passwordHash))) return res.status(401).json({error:{code:"INVALID_CREDENTIALS",message:"Email or password is incorrect"}});
  const t=tokens(user);
  await db.refreshToken.create({data:{userId:user.id,tokenHash:crypto.createHash("sha256").update(t.refreshToken).digest("hex"),expiresAt:new Date(Date.now()+30*864e5)}});
  res.json({data:{user:{id:user.id,name:user.name,email:user.email,role:user.role},...t}});
 }catch(e){next(e);}
});
router.post("/refresh",async(req,res)=>{
 const raw=req.body?.refreshToken;
 if(typeof raw!=="string") return res.status(400).json({error:{code:"INVALID_INPUT",message:"Refresh token required"}});
 const hash=crypto.createHash("sha256").update(raw).digest("hex");
 const stored=await db.refreshToken.findUnique({where:{tokenHash:hash},include:{user:true}});
 if(!stored || stored.revokedAt || stored.expiresAt<new Date() || !stored.user.active) return res.status(401).json({error:{code:"INVALID_REFRESH",message:"Refresh token invalid"}});
 await db.refreshToken.update({where:{id:stored.id},data:{revokedAt:new Date()}});
 const t=tokens(stored.user);
 await db.refreshToken.create({data:{userId:stored.userId,tokenHash:crypto.createHash("sha256").update(t.refreshToken).digest("hex"),expiresAt:new Date(Date.now()+30*864e5)}});
 res.json({data:t});
});
router.post("/signout",async(req,res)=>{
 const raw=req.body?.refreshToken;
 if(typeof raw==="string") await db.refreshToken.updateMany({where:{tokenHash:crypto.createHash("sha256").update(raw).digest("hex"),revokedAt:null},data:{revokedAt:new Date()}});
 res.json({data:{signedOut:true}});
});
export default router;

