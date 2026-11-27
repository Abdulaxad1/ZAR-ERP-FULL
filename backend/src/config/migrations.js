const { DataTypes } = require("sequelize");
const { sequelize, Tenant, AuditLog, User } = require("../models");

// Additive-only schema updates for databases created by earlier ZAR ERP builds.
// No rows or tables are dropped. New Customer and Expense tables are created by sequelize.sync().
async function addColumnIfMissing(model, columnName, definition) {
  const queryInterface = sequelize.getQueryInterface();
  const tableName = model.getTableName();
  const columns = await queryInterface.describeTable(tableName);
  if (!columns[columnName]) {
    await queryInterface.addColumn(tableName, columnName, definition);
    console.log(`[migration] ${tableName}.${columnName} added`);
  }
}

async function runSafeMigrations() {
  await addColumnIfMissing(Tenant, "address", {
    type: DataTypes.STRING(240),
    allowNull: true,
  });
  await addColumnIfMissing(AuditLog, "userId", {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: User.getTableName(), key: "id" },
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
  });

  // Eski yozuvlarda isActive NULL bo‘lsa, login hisobni bloklangan deb hisoblar va
  // "Email yoki parol noto‘g‘ri" xatosi chiqardi. Bunday hisoblarni faollashtiramiz.
  const [activated] = await User.update({ isActive: true }, { where: { isActive: null } });
  if (activated) console.log(`[migration] ${activated} ta foydalanuvchi isActive=NULL dan faollashtirildi`);

  // Bcrypt formatiga o‘tmagan parollar login bilan ishlamaydi. Ularni ro‘yxatga olamiz.
  const users = await User.findAll({ attributes: ["email", "passwordHash"], raw: true });
  const legacy = users.filter((user) => !/^\$2[aby]\$/.test(user.passwordHash || "")).map((user) => user.email);
  if (legacy.length) {
    console.warn(`[migration] ${legacy.length} ta hisobda parol eski formatda: ${legacy.join(", ")}. backend/scripts/reset-password.js bilan tiklang.`);
  }
}

module.exports = { runSafeMigrations };
