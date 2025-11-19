// server.js
const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const path = require("path");
const db = require("./db");

const app = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static("public"));

app.use(
  session({
    secret: "troque-por-uma-senha-forte",
    resave: false,
    saveUninitialized: false,
  })
);

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).send("Dados insuficientes");

  const hashed = await bcrypt.hash(password, 10);

  db.run(
    `INSERT INTO users(username,password) VALUES(?,?)`,
    [username, hashed],
    function (err) {
      if (err) return res.status(400).send("Usuário já existe");
      res.send("Usuário registrado com sucesso!");
    }
  );
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
    if (!user) return res.status(400).send("Usuário não encontrado");
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).send("Senha incorreta");

    req.session.user = username;

    db.run(`INSERT INTO logs(user,action) VALUES(?,?)`, [username, "login"], () => {});
    res.send("Login bem-sucedido!");
  });
});

app.get("/logout", (req, res) => {
  if (req.session.user) {
    db.run(`INSERT INTO logs(user,action) VALUES(?,?)`, [req.session.user, "logout"], () => {});
    req.session.destroy();
  }
  res.redirect("/");
});

app.get("/admin/logs", (req, res) => {
  db.all(`SELECT * FROM logs ORDER BY timestamp DESC`, [], (err, rows) => {
    res.json(rows);
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(3000, () => {
  console.log("Servidor rodando em http://raphael.costa2009");
});
