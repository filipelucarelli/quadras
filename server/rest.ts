/*Cliente - servidor*/
//npm run dev - aplicação 3000
//npm run api:aula - somente a api feita como base 8001

import express, {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cors from "cors";
import createError from "http-errors";
import { conn } from "./db";

const api = Router();


api.use(express.json());
api.use(express.urlencoded({ extended: true }));
api.use(cors());


//8 às 22
const hours = Array.from(
  { length: 14 },
  (_, index) => `${String(index + 8).padStart(2, "0")}:00`
);

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const isHour = (value: string) => hours.includes(value);
const endTime = (start: string) =>
  `${String(Number(start.slice(0, 2)) + 1).padStart(2, "0")}:00`;
const bodyError = (message: string) => createError(400, message);


//Rota raiz
api.get("/", (_req, res) => {
  res.status(200).json({ resposta: "Seja bem-vindo(a) à API de reservas" });
});



// Pegar todas as quadras GET
api.get(["/court", "/courts"], (_req, res, next) => {
  conn("courts")
    .select("*")
    .where("active", 1)
    .orderBy("name")
    .then(dados => res.status(200).json(dados))
    .catch(next);
});

api.get(["/court/:idCourt", "/courts/:idCourt"], (req, res, next) => {
  conn("courts")
    .select("*")
    .where("id", req.params.idCourt)
    .where("active", 1)
    .first()
    .then(dados => res.status(200).json(dados ?? null))
    .catch(next);
});

api.post(["/court", "/courts"], (req, res, next) => {
  const name = String(req.body?.name || "").trim();

  if (!name) {
    return next(bodyError("Informe o nome da quadra."));
  }

  conn("courts")
    .insert({ name, active: 1 })
    .then(dados =>
      res.status(201).json(
        { 
          resposta: "Quadra inserida!", 
          id: dados[0] 
        })
    )
    .catch(next);
});

/*
{
  "courtId": 1,
  "date": "2026-12-10",
  "startTime": "10:00",
  "customerName": "Ana Souza"
}
req.body.courtId
req.body.date
req.body.startTime
req.body.customerName
*/


api.put(["/court/:idCourt", "/courts/:idCourt"], (req, res, next) => {
  const idCourt = req.params.idCourt;
  const name = String(req.body?.name || "").trim();

  if (!name) {
    return next(bodyError("Informe o nome da quadra."));
  }

  conn("courts")
    .where("id", idCourt)
    .update({ name })
    .then(dados => {
      if (!dados) {
        return next(createError(404, "Erro ao editar quadra"));
      }

      res.status(200).json({ resposta: "Quadra editada!" });
    })
    .catch(next);
});

api.delete(["/court/:idCourt", "/courts/:idCourt"], (req, res, next) => {
  const idCourt = req.params.idCourt;

  // Exclusão lógica
  conn("courts")
    .where("id", idCourt)
    .where("active", 1)
    .update({ active: 0 })
    .then(dados => {
      if (!dados) {
        return next(createError(404, "Erro ao excluir quadra"));
      }

      res.status(200).json({ resposta: "Quadra excluída!" });
    })
    .catch(next);
});

api.get(["/reservation", "/reservations"], (req, res, next) => {
  const date = String(req.query.date || "");

  if (!isDate(date)) {
    return next(bodyError("Use a data no formato AAAA-MM-DD."));
  }

  conn("reservations")
    .select("*")
    .where("date", date)
    .orderBy("startTime")
    .then(dados => res.status(200).json(dados))
    .catch(next);
});

api.get(
  ["/reservation/:idReservation", "/reservations/:idReservation"],
  (req, res, next) => {
    conn("reservations")
      .select("*")
      .where("id", req.params.idReservation)
      .first()
      .then(dados => res.status(200).json(dados ?? null))
      .catch(next);
  }
);

api.post(["/reservation", "/reservations"], (req, res, next) => {
  const courtId = Number(req.body?.courtId);
  const date = String(req.body?.date || "");
  const startTime = String(req.body?.startTime || "");
  const customerName = String(req.body?.customerName || "").trim();

  if (!courtId || !isDate(date) || !isHour(startTime) || !customerName) {
    return next(bodyError("Preencha quadra, data, horário e nome."));
  }

  conn("reservations")
    .where({ courtId, date, startTime })
    .first()
    .then(conflict => {
      if (conflict) {
        throw createError(409, "Este horário já está reservado.");
      }

      return conn("reservations").insert({
        courtId,
        date,
        startTime,
        endTime: endTime(startTime),
        customerName,
      });
    })
    .then(dados =>
      res.status(201).json({ resposta: "Reserva inserida!", id: dados[0] })
    )
    .catch(next);
});

api.put(
  ["/reservation/:idReservation", "/reservations/:idReservation"],
  (req, res, next) => {
    const idReservation = req.params.idReservation;
    const courtId = Number(req.body?.courtId);
    const date = String(req.body?.date || "");
    const startTime = String(req.body?.startTime || "");
    const customerName = String(req.body?.customerName || "").trim();

    if (!courtId || !isDate(date) || !isHour(startTime) || !customerName) {
      return next(bodyError("Dados inválidos."));
    }

    conn("reservations")
      .where({ courtId, date, startTime })
      .whereNot("id", idReservation)
      .first()
      .then(conflict => {
        if (conflict) {
          throw createError(409, "Este horário já está reservado.");
        }

        return conn("reservations")
          .where("id", idReservation)
          .update({
            courtId,
            date,
            startTime,
            endTime: endTime(startTime),
            customerName,
          });
      })
      .then(dados => {
        if (!dados) {
          return next(createError(404, "Reserva não encontrada"));
        }

        res.status(200).json({ resposta: "Reserva editada!" });
      })
      .catch(next);
  }
);

api.delete(
  ["/reservation/:idReservation", "/reservations/:idReservation"],
  (req, res, next) => {
    conn("reservations")
      .where("id", req.params.idReservation)
      .delete()
      .then(dados => {
        if (!dados) {
          return next(createError(404, "Reserva não encontrada"));
        }

        res.status(200).json({ resposta: "Reserva excluída!" });
      })
      .catch(next);
  }
);

api.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    const status =
      typeof error === "object" && error && "status" in error
        ? Number(error.status)
        : 500;
    const message = error instanceof Error ? error.message : "Erro interno";

    res.status(status).json({ erro: message });
  }
);

export { api as restRouter, hours as HOURS };
