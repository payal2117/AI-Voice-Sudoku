import { ApolloServer } from '@apollo/server';
import { startServerAndCreateNextHandler } from '@as-integrations/next';
import typeDefs from './typeDefs';
import resolvers from './resolvers';
import sequelize from '@/backend/connection';

const sequelizeConnect = async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ force: false });
        console.log('Connection has been established successfully.');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
}

sequelizeConnect();

const server = new ApolloServer({
  typeDefs,
  resolvers,
});


const handler = startServerAndCreateNextHandler(server);

export { handler as GET, handler as POST };