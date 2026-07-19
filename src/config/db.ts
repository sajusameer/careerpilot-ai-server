import mongoose from "mongoose";

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      console.error("Database connection failed: MONGODB_URI is not defined in environment variables.");
      if (process.env.NODE_ENV === "production") {
        process.exit(1);
      }
      return;
    }

    mongoose.connection.on("connected", () => {
      console.log("MongoDB connected successfully");
    });

    mongoose.connection.on("error", () => {
      console.error("MongoDB connection error occurred");
    });

    mongoose.connection.on("disconnected", () => {
      console.log("MongoDB disconnected");
    });

    await mongoose.connect(mongoURI);
  } catch (error) {
    console.error("Failed to connect to MongoDB: connection error occurred.");
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
  }
};
