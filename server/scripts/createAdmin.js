import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const run = async () => {
  await connectDB();

  const email = "ubaid13733@gmail.com";
  const exists = await User.findOne({ email });

  if (exists) {
    console.log("Admin already exists");
  } else {
    await User.create({
      name: "ubaid",
      email,
      phone: "03111707801",
      password: "@#Ubaid12@#",
      role: "admin",
    });
    console.log("Admin created: ubaid13733@gmail.com / @#Ubaid12@#");
  }

  await mongoose.disconnect();
};

run();