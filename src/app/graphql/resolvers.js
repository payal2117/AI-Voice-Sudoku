import Player from '@/backend/model/player';

const resolvers = {
  Query: {
    players: async () => {
      try {
        return await Player.findAll();
      } catch (error) {
        console.error('Error fetching players:', error);
        throw new Error('Failed to fetch players');
      }
    },
    player: async (_, { id }) => {
      try {
        return await Player.findByPk(id);
      } catch (error) {
        console.error(`Error fetching player with id ${id}:`, error);
        throw new Error(`Failed to fetch player with id ${id}`);
      }
    },
  },
  Mutation: {
    createPlayer: async (_, { firstName, lastName, userName }) => {
      try {
        return await Player.create({ firstName, lastName, userName });
      } catch (error) {
        console.error('Error creating player:', error);
        throw new Error('Failed to create player');
      }
    },
    updatePlayer: async (_, { id, firstName, lastName, userName }) => {
      try {
        const player = await Player.findByPk(id);
        if (!player) {
          throw new Error(`Player with id ${id} not found`);
        }
        
        if (firstName) player.firstName = firstName;
        if (lastName) player.lastName = lastName;
        if (userName) player.userName = userName;
        
        await player.save();
        return player;
      } catch (error) {
        console.error(`Error updating player with id ${id}:`, error);
        throw new Error(`Failed to update player with id ${id}`);
      }
    },
    deletePlayer: async (_, { id }) => {
      try {
        const player = await Player.findByPk(id);
        if (!player) {
          throw new Error(`Player with id ${id} not found`);
        }
        
        await player.destroy();
        return true;
      } catch (error) {
        console.error(`Error deleting player with id ${id}:`, error);
        throw new Error(`Failed to delete player with id ${id}`);
      }
    },
  },
};

export default resolvers;