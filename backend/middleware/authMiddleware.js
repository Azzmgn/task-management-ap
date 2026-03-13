const jwt = require("jsonwebtoken");
const config = require("../config/jwt");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({
      message: "Token tidak ada",
    });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, config.secret);
    req.user = decoded;

    next();
  } catch (err) {
    return res.status(403).json({
      message: "Token tidak valid",
    });
  }
}

module.exports = authMiddleware;
