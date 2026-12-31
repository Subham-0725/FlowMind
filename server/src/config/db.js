import mongoose from "mongoose";
import env from "./env.js";

const connectDB = async () => {
  const connection = await mongoose.connect(env.MONGODB_URI, {
    dbName: "flowmind",
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Connected: ${connection.connection.host}`);
  console.log(`Database: ${connection.connection.name}`);

  return connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

export default connectDB;
