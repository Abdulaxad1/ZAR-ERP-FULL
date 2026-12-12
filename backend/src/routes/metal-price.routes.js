const router = require("express").Router();
const { MetalPrice } = require("../models");
const auth = require("../middleware/auth");
const { allow } = require("../middleware/roles");
const audit = require("../utils/audit");

router.use(auth, (req, res, next) => {
  if (!["COMPANY_ADMIN", "EMPLOYEE"].includes(req.user?.role) || !req.user?.tenantId) {
    return res.status(403).json({ message: "Bu bo‘lim faqat kompaniya foydalanuvchilari uchun" });
  }
  return next();
});

const tenant = (req) => ({ tenantId: req.user.tenantId });
const METALS = ["gold", "silver", "platinum"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Kunlik metall narxlari (eng so'nggi sanadan boshlab)
router.get("/metal-prices", async (req, res, next) => {
  try {
    const rows = await MetalPrice.findAll({
      where: tenant(req),
      order: [["date", "DESC"], ["metal", "ASC"], ["purity", "ASC"]],
      limit: 200,
    });
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

// Bir sana, metall va proba uchun narx bo'lsa yangilanadi, bo'lmasa yaratiladi
router.post("/metal-prices", allow("COMPANY_ADMIN"), async (req, res, next) => {
  try {
    const { date, metal, purity, pricePerGram } = req.body;
    const day = String(date || "");
    const karat = Number(purity);
    const price = Number(pricePerGram);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !METALS.includes(metal) || !Number.isInteger(karat) || karat < 1 || karat > 999 || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: "Sana, metall, proba va narx qiymatlarini tekshiring" });
    }
    const where = { ...tenant(req), date: day, metal, purity: karat };
    let row = await MetalPrice.findOne({ where });
    if (row) {
      await row.update({ pricePerGram: price });
    } else {
      row = await MetalPrice.create({ ...where, pricePerGram: price });
    }
    await audit(req, "UPSERT", "MetalPrice", row.id, { date: day, metal, purity: karat, pricePerGram: price });
    return res.status(201).json(row);
  } catch (error) {
    return next(error);
  }
});

router.delete("/metal-prices/:id", allow("COMPANY_ADMIN"), async (req, res, next) => {
  try {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ message: "Topilmadi" });
    const row = await MetalPrice.findOne({ where: { id: req.params.id, ...tenant(req) } });
    if (!row) return res.status(404).json({ message: "Topilmadi" });
    await row.destroy();
    await audit(req, "DELETE", "MetalPrice", req.params.id, {});
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
