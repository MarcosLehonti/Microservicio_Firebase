import { gql } from "graphql-tag";

const typeDefs = gql`
  type User {
    uid: String
    email: String
    name: String
    message: String
    idToken: String
    refreshToken: String
    expiresIn: String
    firebaseToken: String
    backendToken: String
    userId: String
    role: String
  }

  type Query {
    # Verifica el token de Firebase
    verifyToken(idToken: String!): User
  }

  type Mutation {
    # Registro
    registerUser(name: String!, email: String!, password: String!): User

    # Login
    loginWithEmail(email: String!, password: String!): User
  }
`;

export default typeDefs;
