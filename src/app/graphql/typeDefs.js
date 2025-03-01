const typeDefs = `#graphql
  type Player {
    id: Int
    firstName: String
    lastName: String
    userName: String
    createdAt: String
    updatedAt: String
  }

  type Query {
    players: [Player]
    player(id: Int!): Player
  }

  type Mutation {
    createPlayer(firstName: String!, lastName: String!, userName: String!): Player
    updatePlayer(id: Int!, firstName: String, lastName: String, userName: String): Player
    deletePlayer(id: Int!): Boolean
  }
`;

export default typeDefs;