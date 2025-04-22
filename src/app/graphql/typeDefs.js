const typeDefs = `#graphql
  type Player {
    id: Int
    email: String!
    password: String! 
    userName: String!
    points: Int
  }

  input GetPlayer { 
    email: String! 
    password: String!
  }

  type Query {
    players: [Player]
    player(player: GetPlayer!): Player
  }

  type Mutation {
    createPlayer(email: String!, password: String!, username: String!): Player
    updatePlayer(id: Int!, email: String, password: String, username: String): Player
    deletePlayer(id: Int!): Boolean
    addPoints(id: Int!, difficulty: Int!): Player
    resetPoints(id: Int!): Player
  }
`;

export default typeDefs;