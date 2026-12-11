import { Request,Response,NextFunction } from "express";
import jwt from "jsonwebtoken";
import { PrismaClient, Role } from "@prisma/client";
const prisma = new PrismaClient();
export type AuthRequest = Request & { user?: { id:string; role:Role } };
export async function authenticate(req:AuthRequest,res:Response,next:NextFunction){
  try {
    const token=req.headers.authorization?.replace(/^Bearer\s+/i,"");
    if(!token) return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Sign in required"}});
    const payload=jwt.verify(token,process.env.JWT_ACCESS_SECRET!) as {sub:string;role:Role};
    const user=await prisma.user.findUnique({where:{id:payload.sub},select:{id:true,role:true,active:true}});
    if(!user?.active) return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Account unavailable"}});
    req.user={id:user.id,role:user.role}; next();
  } catch { return res.status(401).json({error:{code:"INVALID_TOKEN",message:"Session is invalid or expired"}}); }
}
export function allow(...roles:Role[]){
  return (req:AuthRequest,res:Response,next:NextFunction)=>{
    if(!req.user || (!roles.includes(req.user.role) && req.user.role!=="ADMIN"))
      return res.status(403).json({error:{code:"FORBIDDEN",message:"Insufficient permissions"}});
    next();
  };
}
