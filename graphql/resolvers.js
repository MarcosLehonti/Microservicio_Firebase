import admin from "../config/firebaseConfig.js";
import { v4 as uuidv4 } from "uuid";
import fetch from "node-fetch";

const resolvers = {
  Query: {
    // Verifica si el token de Firebase es válido
    verifyToken: async (_, { idToken }) => {
      try {
        const decoded = await admin.auth().verifyIdToken(idToken);
        return {
          uid: decoded.uid,
          email: decoded.email,
          message: "✅ Token verificado correctamente",
        };
      } catch (error) {
        throw new Error("❌ Token inválido o expirado");
      }
    },
  },

  Mutation: {
    // Registro: Firebase + Spring Boot
    registerUser: async (_, { name, email, password }) => {
      try {
        // 1️⃣ Crear usuario en Firebase
        const userRecord = await admin.auth().createUser({
          email,
          password,
          displayName: name, // <-- ahora guardamos también el nombre
          uid: uuidv4(),
        });

        // 2️⃣ Registrar también en Spring Boot (GraphQL)
        const springGraphQLUrl =
          process.env.SPRING_BOOT_GRAPHQL_URL || "http://localhost:8080/graphql";

        const graphqlQuery = {
          query: `
            mutation Registro($input: Map_String_String_Input!) {
              registro(input: $input) {
                id
                username
                email
              }
            }
          `,
          variables: {
            input: {
              username: name,
              password,
              email,
            },
          },
        };

        const response = await fetch(springGraphQLUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(graphqlQuery),
        });

        const result = await response.json();

        if (result.errors) {
          console.error("⚠️ Error desde Spring Boot:", result.errors);
          throw new Error("Falló el registro en Spring Boot");
        }

        console.log("✅ Usuario registrado también en Spring Boot:", result.data.registro);

        // 3️⃣ Retornar resultado final
        return {
          uid: userRecord.uid,
          email: userRecord.email,
          name: userRecord.displayName,
          message: "✅ Usuario registrado correctamente en Firebase y Spring Boot",
        };
      } catch (error) {
        console.error("Error en registro:", error);
        throw new Error("❌ Error al registrar usuario");
      }
    },

    // Login: solo Firebase
    loginWithEmail: async (_, { email, password }) => {
      try {
        const response = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email,
              password,
              returnSecureToken: true,
            }),
          }
        );

        const data = await response.json();

        if (data.error)
          throw new Error("❌ Credenciales incorrectas: " + data.error.message);

        return {
          message: "✅ Login exitoso",
          idToken: data.idToken,
          refreshToken: data.refreshToken,
          expiresIn: data.expiresIn,
          email: data.email,
          uid: data.localId,
        };
      } catch (error) {
        console.error("Error en login:", error);
        throw new Error("❌ Error al iniciar sesión");
      }
    },
  },
};

export default resolvers;
