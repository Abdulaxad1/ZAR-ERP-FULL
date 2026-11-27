// Parol qoidasi: 8–100 belgi, kamida bitta harf va bitta raqam.
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/;
const PASSWORD_MESSAGE = "Parol 8–100 belgi bo‘lishi, kamida bitta harf va bitta raqam o‘z ichiga olishi kerak";

function isStrongPassword(password) {
  return PASSWORD_RULE.test(String(password || ""));
}

module.exports = { PASSWORD_RULE, PASSWORD_MESSAGE, isStrongPassword };
