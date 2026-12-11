from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List
from collections import defaultdict
app=FastAPI(title="SupplySphere Planning & Analytics",version="1.0.0")
class Material(BaseModel):
    sku:str
    on_hand:float=Field(ge=0)
    reserved:float=Field(default=0,ge=0)
    reorder_point:float=Field(default=0,ge=0)
    lead_time_days:int=Field(default=0,ge=0)
class DemandLine(BaseModel):
    sku:str
    quantity_per_unit:float=Field(gt=0)
class PlanRequest(BaseModel):
    production_quantity:float=Field(gt=0)
    materials:List[Material]
    bom:List[DemandLine]
    safety_stock_factor:float=Field(default=1.0,ge=0)
@app.get("/health")
def health(): return {"status":"ok","service":"planning"}
@app.post("/mrp/plan")
def plan(payload:PlanRequest):
    stock={m.sku:m for m in payload.materials}
    result=[]
    for line in payload.bom:
        material=stock.get(line.sku)
        if material is None: raise HTTPException(422,detail=f"Missing inventory record for {line.sku}")
        gross=line.quantity_per_unit*payload.production_quantity
        available=max(0,material.on_hand-material.reserved)
        net=max(0,gross+material.reorder_point*payload.safety_stock_factor-available)
        result.append({"sku":line.sku,"gross_requirement":round(gross,4),"available":round(available,4),"shortage":round(net,4),"reorder_required":available<=material.reorder_point,"lead_time_days":material.lead_time_days})
    return {"production_quantity":payload.production_quantity,"requirements":result,"has_shortage":any(x["shortage"]>0 for x in result)}
@app.post("/analytics/inventory-aging")
def aging(records:list[dict]):
    buckets={"0-30":0,"31-60":0,"61-90":0,"90+":0}
    for row in records:
        days=row.get("age_days")
        value=row.get("quantity")
        if not isinstance(days,int) or not isinstance(value,(int,float)) or value<0: raise HTTPException(422,"Each record requires non-negative quantity and integer age_days")
        key="0-30" if days<=30 else "31-60" if days<=60 else "61-90" if days<=90 else "90+"
        buckets[key]+=value
    return {"buckets":buckets}
@app.post("/analytics/production-yield")
def yield_report(payload:dict):
    produced=payload.get("produced",0); accepted=payload.get("accepted",0)
    if not isinstance(produced,(int,float)) or not isinstance(accepted,(int,float)) or produced<=0 or accepted<0 or accepted>produced: raise HTTPException(422,"accepted must be between zero and produced")
    return {"produced":produced,"accepted":accepted,"yield_percent":round(accepted/produced*100,2)}
