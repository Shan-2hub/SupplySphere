"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const auth_1 = require("../middleware/auth");
const r = (0, express_1.Router)(), db = new client_1.PrismaClient();
const id = zod_1.z.string().min(1), qty = zod_1.z.number().positive().finite();
const page = zod_1.z.coerce.number().int().min(1).default(1), limit = zod_1.z.coerce.number().int().min(1).max(100).default(25);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
r.get("/dashboard", wrap(async (_q, s) => {
    const [suppliers, orders, items, workOrders, batches, dispatches, ledger] = await Promise.all([
        db.supplier.count(), db.purchaseOrder.count(), db.item.count(), db.workOrder.count(), db.productionBatch.count(), db.dispatch.count(), db.inventoryLedger.findMany({ take: 10, orderBy: { createdAt: "desc" }, include: { item: true } })
    ]);
    s.json({ data: { suppliers, purchaseOrders: orders, items, workOrders, batches, dispatches, recentLedger: ledger } });
}));
function list(path, model, include) {
    r.get(path, wrap(async (q, s) => {
        const p = page.safeParse(q.query.page), l = limit.safeParse(q.query.limit);
        const pg = p.success ? p.data : 1, sz = l.success ? l.data : 25;
        const [data, total] = await Promise.all([model.findMany({ skip: (pg - 1) * sz, take: sz, orderBy: { createdAt: "desc" }, ...(include ? { include } : {}) }), model.count()]);
        s.json({ data, meta: { page: pg, limit: sz, total, pages: Math.ceil(total / sz) } });
    }));
}
list("/suppliers", db.supplier);
list("/warehouses", db.warehouse, { bins: true });
list("/items", db.item);
list("/purchase-orders", db.purchaseOrder, { supplier: true, lines: { include: { item: true } } });
list("/goods-receipts", db.goodsReceipt, { lines: true });
list("/inventory", db.inventoryLedger, { item: true });
list("/boms", db.bom, { lines: { include: { item: true } } });
list("/work-orders", db.workOrder, { bom: true, reservations: true });
list("/batches", db.productionBatch, { workOrder: true, inspections: true });
list("/quality", db.qualityInspection, { batch: true });
list("/dispatch", db.dispatch, {});
r.post("/suppliers", (0, auth_1.allow)(client_1.Role.PROCUREMENT, client_1.Role.FINANCE), wrap(async (q, s) => {
    const v = zod_1.z.object({ name: zod_1.z.string().min(2), email: zod_1.z.string().email().optional(), phone: zod_1.z.string().optional(), leadTimeDays: zod_1.z.number().int().min(0).default(0) }).parse(q.body);
    s.status(201).json({ data: await db.supplier.create({ data: v }) });
}));
r.post("/warehouses", (0, auth_1.allow)(client_1.Role.WAREHOUSE), wrap(async (q, s) => {
    const v = zod_1.z.object({ name: zod_1.z.string().min(2), code: zod_1.z.string().min(2), location: zod_1.z.string().optional() }).parse(q.body);
    s.status(201).json({ data: await db.warehouse.create({ data: v }) });
}));
r.post("/items", (0, auth_1.allow)(client_1.Role.PROCUREMENT, client_1.Role.WAREHOUSE), wrap(async (q, s) => {
    const v = zod_1.z.object({ sku: zod_1.z.string().min(1), name: zod_1.z.string().min(2), unit: zod_1.z.string().min(1), reorderPoint: qty.default(0) }).parse(q.body);
    s.status(201).json({ data: await db.item.create({ data: { ...v, reorderPoint: v.reorderPoint } }) });
}));
r.post("/purchase-orders", (0, auth_1.allow)(client_1.Role.PROCUREMENT), wrap(async (q, s) => {
    const v = zod_1.z.object({ number: zod_1.z.string().min(2), supplierId: id, expectedAt: zod_1.z.string().datetime().optional(), lines: zod_1.z.array(zod_1.z.object({ itemId: id, quantity: qty, unitPrice: zod_1.z.number().min(0) })).min(1) }).parse(q.body);
    const po = await db.purchaseOrder.create({ data: { number: v.number, supplierId: v.supplierId, expectedAt: v.expectedAt ? new Date(v.expectedAt) : undefined, lines: { create: v.lines } } });
    s.status(201).json({ data: po });
}));
r.post("/goods-receipts", (0, auth_1.allow)(client_1.Role.WAREHOUSE), wrap(async (q, s) => {
    const v = zod_1.z.object({ receiptNumber: zod_1.z.string().min(2), purchaseOrderId: id, warehouseId: id, idempotencyKey: zod_1.z.string().min(8), lines: zod_1.z.array(zod_1.z.object({ itemId: id, quantity: qty })).min(1) }).parse(q.body);
    const result = await db.$transaction(async (tx) => {
        const prior = await tx.goodsReceipt.findUnique({ where: { idempotencyKey: v.idempotencyKey } });
        if (prior)
            return prior;
        const po = await tx.purchaseOrder.findUnique({ where: { id: v.purchaseOrderId }, include: { lines: true } });
        if (!po || po.status === "CANCELLED")
            throw Object.assign(new Error("Purchase order is unavailable"), { status: 409 });
        for (const line of v.lines) {
            const pol = po.lines.find(x => x.itemId === line.itemId);
            if (!pol || Number(pol.receivedQuantity) + line.quantity > Number(pol.quantity))
                throw Object.assign(new Error("Receipt exceeds ordered quantity"), { status: 422 });
        }
        const receipt = await tx.goodsReceipt.create({ data: { receiptNumber: v.receiptNumber, purchaseOrderId: v.purchaseOrderId, warehouseId: v.warehouseId, idempotencyKey: v.idempotencyKey, lines: { create: v.lines } } });
        for (const line of v.lines) {
            await tx.purchaseOrderLine.updateMany({ where: { orderId: po.id, itemId: line.itemId }, data: { receivedQuantity: { increment: line.quantity } } });
            await tx.inventoryLedger.create({ data: { itemId: line.itemId, warehouseId: v.warehouseId, type: client_1.LedgerType.RECEIPT, quantity: line.quantity, reference: receipt.id, idempotencyKey: `${v.idempotencyKey}:${line.itemId}` } });
        }
        const updated = await tx.purchaseOrder.findUnique({ where: { id: po.id }, include: { lines: true } });
        await tx.purchaseOrder.update({ where: { id: po.id }, data: { status: updated.lines.every(x => Number(x.receivedQuantity) >= Number(x.quantity)) ? client_1.OrderStatus.RECEIVED : client_1.OrderStatus.PARTIALLY_RECEIVED } });
        await tx.auditLog.create({ data: { userId: q.user.id, action: "GOODS_RECEIVED", entity: "GoodsReceipt", entityId: receipt.id } });
        return receipt;
    });
    s.status(201).json({ data: result });
}));
r.post("/boms", (0, auth_1.allow)(client_1.Role.PRODUCTION), wrap(async (q, s) => {
    const v = zod_1.z.object({ productSku: zod_1.z.string().min(1), version: zod_1.z.number().int().positive(), lines: zod_1.z.array(zod_1.z.object({ itemId: id, quantityPerUnit: qty })).min(1) }).parse(q.body);
    s.status(201).json({ data: await db.bom.create({ data: { productSku: v.productSku, version: v.version, lines: { create: v.lines } } }) });
}));
r.post("/work-orders", (0, auth_1.allow)(client_1.Role.PRODUCTION), wrap(async (q, s) => {
    const v = zod_1.z.object({ number: zod_1.z.string().min(2), productSku: zod_1.z.string().min(1), bomId: id, plannedQuantity: qty, dueAt: zod_1.z.string().datetime().optional() }).parse(q.body);
    s.status(201).json({ data: await db.workOrder.create({ data: { ...v, dueAt: v.dueAt ? new Date(v.dueAt) : undefined } }) });
}));
r.post("/work-orders/:id/reserve", (0, auth_1.allow)(client_1.Role.WAREHOUSE, client_1.Role.PRODUCTION), wrap(async (q, s) => {
    const v = zod_1.z.object({ warehouseId: id, idempotencyKey: zod_1.z.string().min(8) }).parse(q.body);
    const result = await db.$transaction(async (tx) => {
        const wo = await tx.workOrder.findUnique({ where: { id: String(q.params.id) }, include: { bom: { include: { lines: true } } } });
        if (!wo)
            throw Object.assign(new Error("Work order not found"), { status: 404 });
        const existing = await tx.materialReservation.findMany({ where: { workOrderId: wo.id, idempotencyKey: v.idempotencyKey } });
        if (existing.length)
            return existing;
        const reservations = [];
        for (const line of wo.bom.lines) {
            const required = Number(line.quantityPerUnit) * Number(wo.plannedQuantity);
            const entries = await tx.inventoryLedger.findMany({ where: { itemId: line.itemId, warehouseId: v.warehouseId } });
            const reserved = await tx.materialReservation.aggregate({ where: { itemId: line.itemId, warehouseId: v.warehouseId, status: "RESERVED" }, _sum: { quantity: true } });
            const available = entries.reduce((n, x) => n + (["RECEIPT", "PRODUCTION_OUTPUT", "ADJUSTMENT"].includes(x.type) ? Number(x.quantity) : -Number(x.quantity)), 0) - Number(reserved._sum.quantity || 0);
            if (available < required)
                throw Object.assign(new Error(`Insufficient stock for item ${line.itemId}`), { status: 409 });
            reservations.push(await tx.materialReservation.create({ data: { workOrderId: wo.id, itemId: line.itemId, warehouseId: v.warehouseId, quantity: required, idempotencyKey: `${v.idempotencyKey}:${line.itemId}` } }));
        }
        await tx.workOrder.update({ where: { id: wo.id }, data: { status: client_1.WorkStatus.RESERVED } });
        return reservations;
    }, { isolationLevel: "Serializable" });
    s.json({ data: result });
}));
r.post("/work-orders/:id/release", (0, auth_1.allow)(client_1.Role.PRODUCTION), wrap(async (q, s) => {
    const wo = await db.workOrder.findUnique({ where: { id: String(q.params.id) }, include: { reservations: true, bom: true } });
    if (!wo || !wo.reservations.length)
        throw Object.assign(new Error("Work order must be reserved before release"), { status: 409 });
    s.json({ data: await db.workOrder.update({ where: { id: wo.id }, data: { status: client_1.WorkStatus.RELEASED } }) });
}));
r.post("/batches", (0, auth_1.allow)(client_1.Role.PRODUCTION), wrap(async (q, s) => {
    const v = zod_1.z.object({ batchNumber: zod_1.z.string().min(2), workOrderId: id, quantity: qty }).parse(q.body);
    s.status(201).json({ data: await db.productionBatch.create({ data: v }) });
}));
r.post("/quality", (0, auth_1.allow)(client_1.Role.QUALITY), wrap(async (q, s) => {
    const v = zod_1.z.object({ batchId: id, status: zod_1.z.nativeEnum(client_1.QualityStatus), notes: zod_1.z.string().max(2000).optional() }).parse(q.body);
    const result = await db.$transaction(async (tx) => {
        const inspection = await tx.qualityInspection.create({ data: { ...v, inspectorId: q.user.id } });
        await tx.productionBatch.update({ where: { id: v.batchId }, data: { qualityStatus: v.status } });
        await tx.auditLog.create({ data: { userId: q.user.id, action: "QUALITY_" + v.status, entity: "ProductionBatch", entityId: v.batchId } });
        return inspection;
    });
    s.status(201).json({ data: result });
}));
r.post("/dispatch", (0, auth_1.allow)(client_1.Role.WAREHOUSE, client_1.Role.FINANCE), wrap(async (q, s) => {
    const v = zod_1.z.object({ dispatchNumber: zod_1.z.string().min(2), batchId: id, quantity: qty, destination: zod_1.z.string().min(2) }).parse(q.body);
    const batch = await db.productionBatch.findUnique({ where: { id: v.batchId } });
    if (!batch || batch.qualityStatus !== "PASSED" || Number(v.quantity) > Number(batch.quantity))
        throw Object.assign(new Error("Batch must pass quality and dispatch quantity must be within produced quantity"), { status: 409 });
    s.status(201).json({ data: await db.dispatch.create({ data: v }) });
}));
r.post("/inventory/adjustments", (0, auth_1.allow)(client_1.Role.WAREHOUSE, client_1.Role.FINANCE), wrap(async (q, s) => {
    const v = zod_1.z.object({ itemId: id, warehouseId: id, quantity: zod_1.z.number().finite().refine(n => n !== 0), reason: zod_1.z.string().min(5), idempotencyKey: zod_1.z.string().min(8) }).parse(q.body);
    const entry = await db.$transaction(async (tx) => {
        const e = await tx.inventoryLedger.create({ data: { ...v, type: client_1.LedgerType.ADJUSTMENT, reference: v.reason } });
        await tx.auditLog.create({ data: { userId: q.user.id, action: "STOCK_ADJUSTMENT", entity: "InventoryLedger", entityId: e.id, details: { reason: v.reason } } });
        return e;
    });
    s.status(201).json({ data: entry });
}));
exports.default = r;
