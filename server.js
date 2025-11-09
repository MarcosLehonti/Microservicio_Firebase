// server.js
import express from "express";
import cors from "cors";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import dotenv from "dotenv";

dotenv.config();

import { typeDefs } from "./schema/authSchema.js";
import { resolvers } from "./resolvers/authResolver.js"; // <-- si tu carpeta es "resolvers", cámbialo a "./resolvers/authResolver.js"

const app = express();

// Middlewares de Express
app.use(cors());
app.use(express.json()); // reemplaza body-parser

// Crear servidor Apollo (v4 compatible)
const server = new ApolloServer({
  typeDefs,
  resolvers,
});

await server.start();

// Conectar Apollo + Express
app.use(
  "/graphql",
  // expressMiddleware acepta una función que recibe el contexto; aquí dejamos el básico
  expressMiddleware(server, {
    context: async ({ req }) => {
      // ejemplo: puedes pasar headers, token, etc. al contexto
      return { headers: req.headers };
    },
  })
);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor GraphQL listo en http://localhost:${PORT}/graphql`);
});
