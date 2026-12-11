from fastapi.testclient import TestClient
from app.main import app
client=TestClient(app)
def test_mrp_shortage():
    response=client.post("/mrp/plan",json={"production_quantity":10,"materials":[{"sku":"RM-A","on_hand":5,"reserved":1,"reorder_point":2}],"bom":[{"sku":"RM-A","quantity_per_unit":1.5}]})
    assert response.status_code==200
    assert response.json()["requirements"][0]["shortage"]==13
def test_mrp_rejects_missing_material():
    response=client.post("/mrp/plan",json={"production_quantity":2,"materials":[],"bom":[{"sku":"MISSING","quantity_per_unit":1}]})
    assert response.status_code==422
def test_yield():
    assert client.post("/analytics/production-yield",json={"produced":100,"accepted":95}).json()["yield_percent"]==95
def test_invalid_yield():
    assert client.post("/analytics/production-yield",json={"produced":0,"accepted":1}).status_code==422
