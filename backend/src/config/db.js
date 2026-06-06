import mongoose from "mongoose";

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mern_app";

  await mongoose.connect(mongoUri);
  if (!process.env.MONGO_URI) {
    console.log("MONGO_URI not set, using default local MongoDB URI");
  }
  console.log("MongoDB connected");
};
