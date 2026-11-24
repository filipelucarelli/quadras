const express = require("express");
const knex = require("knex");
const httpErrors = require("http-errors");
const cors = require("cors");

const PORT = process.env.API_PORT || 8001;
const HOSTNAME = process.env.API_HOST || "localhost";
const conn = knex({
  client: "mysql2",
  connection: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "quadras",
  },
});

const api = express();
api.use(express.json());
api.use(express.urlencoded({ extended: true }));
api.use(cors());

const hours = Array.from({ length: 14 }, (_, index) => `${String(index + 8).padStart(2, "0")}:00`);
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value);
const isHour = value => hours.includes(value);
const endTime = start => `${String(Number(start.slice(0, 2)) + 1).padStart(2, "0")}:00`;

api.get("/", (_req, res) => {
  res.status(200).json({ resposta: "Seja bem-vindo(a) à API de reservas" });
});

api.get("/court", (_req, res, next) => {
  conn("courts").select("*").where("active", 1).orderBy("name")
    .then(dados => res.status(200).json(dados)).catch(next);
});


api.get( '/court/:idCourt' , (req, res, next)=>{
    const idCourt = req.params.idCourt
    conn("courts")
        .select("*")
        .where("id", idCourt)
        .where("active", 1)
        .first()
        .then( (dados) => {
            res.status(200)
            res.json( dados )
        } )
        .catch( next )
} )




api.use((error, _req, res, _next) => {
  res.status(error.status || 500).json({ erro: error.message || "Erro interno" });
});

api.listen(PORT, () => console.log(`API rodando em http://${HOSTNAME}:${PORT}`));
