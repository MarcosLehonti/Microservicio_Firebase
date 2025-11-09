import gql from "graphql-tag";

export const typeDefs = gql`
  type User {
    # 🔹 Datos comunes
    uid: String
    email: String
    name: String
    message: String

    # 🔹 Tokens y tiempos de Firebase
    idToken: String
    refreshToken: String
    expiresIn: String

    # 🔹 Tokens y datos del backend (Spring Boot)
    firebaseToken: String
    Token: String #
    userId: String
    role: String
  }

  type Query {
    # Verifica el token de Firebase
    verifyToken(idToken: String!): User
  }

  type Mutation {
    # Registro: crea usuario en Firebase y en Spring Boot
    registerUser(name: String!, email: String!, password: String!): User

    # Login: autentica el usuario en Firebase y en Spring Boot
    loginWithEmail(email: String!, password: String!): User
  }
`;
