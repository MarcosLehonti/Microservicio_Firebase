import admin from "../config/firebaseConfig.js";
import { v4 as uuidv4 } from "uuid";
import fetch from "node-fetch";

export const resolvers = {
  Query: {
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
    registerUser: async (_, { name, email, password }) => {
      try {
        // 1️⃣ Crear usuario en Firebase
        const userRecord = await admin.auth().createUser({
          email,
          password,
          uid: uuidv4(),
          displayName: name, // 👈 Guardamos también el nombre
        });

        // 2️⃣ Registrar usuario también en Spring Boot (GraphQL)
        const springGraphQLUrl =
          process.env.SPRING_BOOT_GRAPHQL_URL || "https://backend-historialclinico-sofware2.onrender.com/graphql";

        // ✅ Mutación GraphQL correcta (sin variables)
        const graphqlQuery = {
          query: `
            mutation {
              registro(input: {
                username: "${name}",
                password: "${password}",
                email: "${email}"
              }) {
                id
                username
                email
              }
            }
          `,
        };

        const response = await fetch(springGraphQLUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(graphqlQuery),
        });

        const result = await response.json();

        // 🧩 Log detallado para depurar respuestas del microservicio
        console.log("🔍 Respuesta completa desde Spring Boot:", JSON.stringify(result, null, 2));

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
        console.error("❌ Error en registro completo:");
        console.error("Mensaje:", error.message);
        console.error("Stack:", error.stack);

        // Si viene de Firebase Admin
        if (error.errorInfo) {
          console.error("Código de error Firebase:", error.errorInfo.code);
          console.error("Mensaje Firebase:", error.errorInfo.message);
        }

        // Si viene de la respuesta de Spring Boot
        if (error.response) {
          try {
            console.error("Respuesta Spring Boot:", await error.response.text());
          } catch {
            console.error("No se pudo obtener respuesta del backend de Spring Boot.");
          }
        }

        throw new Error("❌ Error al registrar usuario");
      }
    },

    loginWithEmail: async (_, { email, password }) => {
  try {
    // 1️⃣ LOGIN EN FIREBASE
    const firebaseResponse = await fetch(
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

    const firebaseData = await firebaseResponse.json();

    if (firebaseData.error)
      throw new Error("❌ Credenciales incorrectas: " + firebaseData.error.message);

    // 🔹 Datos de Firebase
    const idToken = firebaseData.idToken;
    const refreshToken = firebaseData.refreshToken;
    const expiresIn = firebaseData.expiresIn;
    const uid = firebaseData.localId;

    // 2️⃣ LOGIN EN SPRING BOOT
    const springGraphQLUrl =
      process.env.SPRING_BOOT_GRAPHQL_URL || "http://localhost:8080/graphql";

    const graphqlQuery = {
      query: `
        mutation {
          login(input: {
            email: "${email}",
            password: "${password}"
          }) {
            token
            usuarioId
            rol
          }
        }
      `,
    };

    const springResponse = await fetch(springGraphQLUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(graphqlQuery),
    });

    const springResult = await springResponse.json();
    console.log("🔍 Respuesta desde Spring Boot:", JSON.stringify(springResult, null, 2));

    if (springResult.errors) {
      console.error("⚠️ Error desde Spring Boot:", springResult.errors);
      throw new Error("Falló el login en Spring Boot");
    }

    const backendData = springResult.data.login;

    // 3️⃣ RETORNAR TODO con nombres correctos
    return {
      message: "✅ Login exitoso en Firebase y Spring Boot",
      idToken: idToken,               // 🔹 token Firebase
      refreshToken: refreshToken,     // 🔹 refresh token Firebase
      expiresIn: expiresIn,           // 🔹 expiración
      firebaseToken: idToken,         // 🔹 redundancia si deseas
      Token: backendData.token, // 🔹 token Spring Boot
      userId: backendData.usuarioId,
      role: backendData.rol,
      email: firebaseData.email,
      uid: uid,
      name: firebaseData.displayName || null,
    };
  } catch (error) {
    console.error("❌ Error en login completo:");
    console.error("Mensaje:", error.message);
    console.error("Stack:", error.stack);
    throw new Error("❌ Error al iniciar sesión en Firebase o Spring Boot");
  }
},






    

  },
};
