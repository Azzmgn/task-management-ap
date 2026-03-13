const fs = require("fs");
const jwt = require("jsonwebtoken");
const config = require("../config/jwt");

const usersFile = "./data/users.json";

function readUsers() {
  try {
    const data = fs.readFileSync(usersFile, "utf8");
    if (!data.trim()) return [];
    
    const parsed = JSON.parse(data);
    
    // Pastikan hasil parse adalah array, jika {}, ubah jadi []
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    // Jika file tidak ada, kosong, atau rusak, kembalikan array kosong
    return [];
  }
}

function saveUsers(data) {
  // Pastikan data yang disimpan adalah array
  const arrayToSave = Array.isArray(data) ? data : [];
  fs.writeFileSync(usersFile, JSON.stringify(arrayToSave, null, 2));
}

exports.register = (req, res) => {
  const { username, password } = req.body;

  // Validasi: username dan password wajib ada dan tidak kosong
  if (!username || !password || username.trim() === "" || password.trim() === "") {
    return res.status(400).json({
      message: "Username dan password wajib diisi",
    });
  }

  let users = readUsers();

  const exist = users.find((u) => u && u.username === username);

  if (exist) {
    return res.status(400).json({
      message: "User sudah ada",
    });
  }

  // Tambahkan user baru ke array
  users.push({ 
    username: username.trim(), 
    password: password.trim() 
  });

  saveUsers(users);

  res.json({
    message: "Register berhasil",
  });
};

exports.login = (req, res) => {
  const { username, password } = req.body;

  const users = readUsers();

  const user = users.find(
    (u) => u.username === username && u.password === password,
  );

  if (!user) {
    return res.status(401).json({
      message: "Login gagal",
    });
  }

  const accessToken = jwt.sign({ username }, config.secret, {
    expiresIn: config.expiresIn,
  });

  const refreshToken = jwt.sign({ username }, config.refreshSecret, {
    expiresIn: config.refreshExpiresIn,
  });

  res.json({ accessToken, refreshToken });
};

exports.refresh = (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh token tidak ditemukan" });
  }

  jwt.verify(refreshToken, config.refreshSecret, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "Refresh token tidak valid" });
    }

    const accessToken = jwt.sign({ username: decoded.username }, config.secret, {
      expiresIn: config.expiresIn,
    });

    res.json({ accessToken });
  });
};

exports.logout = (req, res) => {
  res.json({
    message: "Logout berhasil",
  });
};
