/*
Professor, essa pasta (api) não faz parte funcional do projeto, apenas mantive-a para
testar as rotas exatamente como aprendemos em aula, essa usei a base da última aula 
como exemplo para depois de tudo funcionando fazer a server/rest.ts
*/
//npm run api - somente a api feita como base 8001
//no projeto tenho a api funcional na pasta server/rest.ts já aplicada ao projeto

const express = require("express"); //criar o servidor HTTP e as rotas da API.
const knex = require("knex"); // facilita o acesso ao banco de dados.
const httpErrors = require("http-errors"); //criar erros HTTP
const cors = require("cors"); //permite que uma aplicação aceite requisições vindas de outro endereço ou porta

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

api.post( '/court' , (req, res, next)=>{
    const name = String( req.body?.name || "" ).trim()
    if( !name ){
        return next( httpErrors( 400 , "Informe o nome da quadra." ) )
    }
    conn("courts")
        .insert({ name , active: 1 })
        .then( (dados) => {
            res.status( 201 )
            res.json({ resposta: "Quadra inserida!" , id: dados[0] })
        } )
        .catch( next )
} )

api.put( '/court/:idCourt' , (req, res, next)=>{
    const idCourt = req.params.idCourt
    const name = String( req.body?.name || "" ).trim()
    if( !name ){
        return next( httpErrors( 400 , "Informe o nome da quadra." ) )
    }
    conn("courts")
        .where( "id" , idCourt )
        .update({ name })
        .then( (dados) => {
            if( !dados ){
                return next( httpErrors( 404 , "Erro ao editar quadra" ) )
            }
            res.status( 200 )
            res.json({ resposta: "Quadra editada!" })
        } )
        .catch( next )
} )

api.delete( '/court/:idCourt' , (req, res, next)=>{
    const idCourt = req.params.idCourt
    conn("courts")
        .where( "id" , idCourt )
        .where("active", 1) //aqui vou somente excluir as que estao ativas
        .update({ active: 0 })
        .then( (dados) => {
            if( !dados ){
                return next( httpErrors( 404 , "Erro ao excluir quadra" ) )
            }
            res.status( 200 )
            res.json({ resposta: "Quadra excluída!" })
        } )
        .catch( next )
} )

//Todas as reservas
api.get( '/reservation' , (req, res, next)=>{
    const date = String( req.query.date || "" )
    if( !isDate( date ) ){
        return next( httpErrors( 400 , "Use a data no formato AAAA-MM-DD." ) )
    }
    conn("reservations")
        .select("*")
        .where( "date" , date )
        .orderBy("startTime")
        .then( (dados) => {
            res.status( 200 )
            res.json( dados )
        } )
        .catch( next )
} )

api.get( '/reservation/:idReservation' , (req, res, next)=>{
    const idReservation = req.params.idReservation
    conn("reservations")
        .select("*")
        .where( "id" , idReservation )
        .first()
        .then( (dados) => {
            res.status( 200 )
            res.json( dados )
        } )
        .catch( next )
} )

api.post( '/reservation' , (req, res, next)=>{
    const courtId = Number( req.body?.courtId )
    const date = String( req.body?.date || "" )
    const startTime = String( req.body?.startTime || "" )
    const customerName = String( req.body?.customerName || "" ).trim()
    if( !courtId || !isDate( date ) || !isHour( startTime ) || !customerName ){
        return next( httpErrors( 400 , "Preencha quadra, data, horário e nome." ) )
    }
    conn("reservations")
        .where({ courtId , date , startTime })
        .first()
        .then( (conflict) => {
            if( conflict ){
                throw httpErrors( 409 , "Este horário já está reservado." )
            }
            return conn("reservations")
                .insert({ courtId , date , startTime , endTime: endTime( startTime ) , customerName })
        } )
        .then( (dados) => {
            res.status( 201 )
            res.json({ resposta: "Reserva inserida!" , id: dados[0] })
        } )
        .catch( next )
} )

api.put( '/reservation/:idReservation' , (req, res, next)=>{
    const idReservation = req.params.idReservation
    const courtId = Number( req.body?.courtId )
    const date = String( req.body?.date || "" )
    const startTime = String( req.body?.startTime || "" )
    const customerName = String( req.body?.customerName || "" ).trim()
    if( !courtId || !isDate( date ) || !isHour( startTime ) || !customerName ){
        return next( httpErrors( 400 , "Dados inválidos." ) )
    }
    conn("reservations")
        .where({ courtId , date , startTime })
        .whereNot( "id" , idReservation )
        .first()
        .then( (conflict) => {
            if( conflict ){
                throw httpErrors( 409 , "Este horário já está reservado." )
            }
            return conn("reservations")
                .where( "id" , idReservation )
                .update({ courtId , date , startTime , endTime: endTime( startTime ) , customerName })
        } )
        .then( (dados) => {
            if( !dados ){
                return next( httpErrors( 404 , "Reserva não encontrada" ) )
            }
            res.status( 200 )
            res.json({ resposta: "Reserva editada!" })
        } )
        .catch( next )
} )

api.delete( '/reservation/:idReservation' , (req, res, next)=>{
    const idReservation = req.params.idReservation
    conn("reservations")
        .where( "id" , idReservation )
        .delete()
        .then( (dados) => {
            if( !dados ){
                return next( httpErrors( 404 , "Reserva não encontrada" ) )
            }
            res.status( 200 )
            res.json({ resposta: "Reserva excluída!" })
        } )
        .catch( next )
} )


api.use((error, _req, res, _next) => {
  res.status(error.status || 500).json({ erro: error.message || "Erro interno" });
});

api.listen(PORT, () => console.log(`API rodando em http://${HOSTNAME}:${PORT}`));
