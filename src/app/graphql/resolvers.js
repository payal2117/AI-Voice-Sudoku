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
    player: async (_, { player }) => { 
      try {
        return await Player.findOne({
          where: {
            email: player.email, 
            password: player.password
          }
        });  
      } catch (error) {
        console.error(`Error fetching player:`, error);
        throw new Error(`Failed to fetch player`);
      }
    },
  },
  Mutation: {
    createPlayer: async (_, { email, password, username }) => {
      try {
        const existingEmail = await Player.findOne({ 
          where: { 
            email: email 
          } 
        });
    
        const existingUsername = await Player.findOne({
          where: {
            userName: username
          }
        });
        
        if (existingEmail) {
          return { error: "Email already registered" };
        }
        
        if (existingUsername) {
          return { error: "Username already taken" };
        }
        
        return await Player.create({ email, password, userName: username });
      } catch (error) {
        console.error('Error creating player:', error);
        throw new Error('Failed to create player');
      }
    },
    updatePlayer: async (_, { id, email, password, username }) => {
      try {
        const player = await Player.findByPk(id);
        if (!player) {
          throw new Error(`Player with id ${id} not found`);
        }
        
        if (email) player.email = email;
        if (password) player.password = password;
        if (username) player.userName = username;
        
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