import { DataTypes, STRING } from 'sequelize';
import sequelize from '../connection.js';

const Player = sequelize.define(
  'Player',
  {
    id: { 
      type: DataTypes.NUMBER, 
      autoIncrement: true, 
      primaryKey: true, 
      unique: true
    }, 
    firstName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userName: {
      type: DataTypes.STRING, 
      allowNull: false, 
      unique: true
    }
  },
);

(async () => { 
  try {
    await sequelize.sync({ alter: true });
    console.log('Player table synchronized successfully');
  } catch (error) {
    console.error('Failed to synchronize Player table:', error);
  }
})();

export default Player;