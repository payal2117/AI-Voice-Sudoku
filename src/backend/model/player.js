import { DataTypes, STRING } from 'sequelize';
import sequelize from '../connection.js';

const Player = sequelize.define(
  'Player',
  {
    id: { 
      type: DataTypes.INTEGER, 
      autoIncrement: true, 
      primaryKey: true, 
      unique: true
    }, 
    email: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userName: {
      type: DataTypes.STRING, 
      allowNull: false, 
      unique: true
    },
    points: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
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