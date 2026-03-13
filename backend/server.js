const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Melayani file statis dari folder 'frontend'
app.use(express.static('frontend'));

app.use("/auth", authRoutes);
app.use("/tasks", taskRoutes);

// Route default mengarah ke login
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
