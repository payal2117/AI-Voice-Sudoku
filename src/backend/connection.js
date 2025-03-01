import { Sequelize } from 'sequelize';
import pg from 'pg'


const sequelize = new Sequelize(`postgres://${process.env.DATABASE_USER}:${process.env.DATABASE_PASSWORD}@${process.env.DATABASE_HOST}/${process.env.DATABASE_NAME}?sslmode=require`, {
  dialect: 'postgres',
  dialectModule: pg,
  ssl: 'require',
}) 


const buildConnection = async () => { 
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
}


export default sequelize; 