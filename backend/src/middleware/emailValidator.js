const dns = require("dns").promises;
const validator = require("validator");
const disposableDomains = require("disposable-email-domains");

const blockedDomains = ["example.com", "test.com", "fake.com"];

async function validateEmail(req, res, next) {
  const { email } = req.body || {};

  // allow empty email if optional
  if (!email) {
    return next();
  }

  if (!validator.isEmail(email)) {
    return res.status(400).json({
      message: "Correo electrónico inválido / Invalid email format",
    });
  }

  const domain = email.split("@")[1].toLowerCase();

  if (blockedDomains.includes(domain)) {
    return res.status(400).json({
      message: "Dominio de correo no permitido / Fake email domain",
    });
  }

  if (disposableDomains.includes(domain)) {
    return res.status(400).json({
      message:
        "Correos temporales no permitidos / Disposable emails are not allowed",
    });
  }

  try {
    const mx = await dns.resolveMx(domain);

    if (!mx.length) {
      return res.status(400).json({
        message:
          "El dominio no puede recibir correos / Email domain cannot receive emails",
      });
    }
  } catch {
    return res.status(400).json({
      message: "El dominio del correo no existe / Email domain does not exist",
    });
  }

  next();
}

module.exports = {
  validateEmail,
};
