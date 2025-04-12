const typeDefs = `#graphql
  type Player {
    id: Int
    email: String!
    password: String! 
    userName: String!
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
  }
`;

export default typeDefs;