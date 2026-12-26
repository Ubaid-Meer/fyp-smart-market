
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const run = async () => {
  try {
    await connectDB();

    const email = "ubaid13733@gmail.com";
    const password = process.env.ADMIN_PASSWORD;

    if (!password) {
      throw new Error("ADMIN_PASSWORD is missing from .env");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let user = await User.findOne({ email });

    if (user) {
      // Update existing admin
      user.name = "ubaid";
      user.password = hashedPassword;
      user.role = "admin";
      user.isActive = true;

      await user.save();

      console.log("Existing admin credentials updated.");
    } else {
      // Create new admin
      await User.create({
        name: "ubaid",
        email,
        phone: "03111707801",
        password: hashedPassword,
        role: "admin",
        isActive: true,
      });

      console.log("Admin account created successfully.");
    }

  } catch (error) {
    console.error("Admin seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
