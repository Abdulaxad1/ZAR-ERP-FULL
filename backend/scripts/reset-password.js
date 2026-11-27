// Foydalanish (backend papkasidan):
//   node scripts/reset-password.js owner@company.uz "YangiParol123"
//
// Foydalanuvchi parolini login bilan bir xil bcrypt (cost 12) usulida qayta yozadi
// va hisobni faollashtiradi (isActive = true). Ma’lumotlar o‘chirilmaydi.
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const bcrypt = require("bcryptjs");
const { sequelize, User } = require("../src/models");
const { isStrongPassword, PASSWORD_MESSAGE } = require("../src/utils/password");

(async () => {
  const email = String(process.argv[2] || "").trim().toLowerCase();
  const password = String(process.argv[3] || "");

  if (!email || !isStrongPassword(password)) {
    console.error("Ishlatish: node scripts/reset-password.js <email> <yangi_parol>. " + PASSWORD_MESSAGE);
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.error("Foydalanuvchi topilmadi: " + email);
      process.exitCode = 1;
      return;
    }
    await user.update({ passwordHash: await bcrypt.hash(password, 12), isActive: true });
    console.log("Parol yangilandi va hisob faollashtirildi: " + email + " (role=" + user.role + ")");
  } catch (error) {
    console.error("Xato:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
