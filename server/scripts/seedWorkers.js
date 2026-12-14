import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";

const workers = [
  { name: "Imran Khan", category: "Electrician", skills: ["House wiring", "Fan installation"], rate: 800, exp: 10, area: "Hayatabad", rating: 4.8, count: 32, status: "verified", available: true },
  { name: "Zahid Ali", category: "Plumber", skills: ["Pipe repair", "Bathroom fitting"], rate: 600, exp: 6, area: "University Town", rating: 4.5, count: 18, status: "verified", available: true },
  { name: "Farhan Shah", category: "Carpenter", skills: ["Doors", "Wardrobes", "Polish"], rate: 900, exp: 12, area: "Saddar", rating: 4.2, count: 9, status: "pending", available: true },
  { name: "Bilal Ahmad", category: "Painter", skills: ["Interior paint", "Distemper"], rate: 500, exp: 4, area: "Hayatabad", rating: 3.9, count: 5, status: "unverified", available: false },
  { name: "Noman Gul", category: "AC Technician", skills: ["AC repair", "Gas filling", "Installation"], rate: 1200, exp: 8, area: "Gulbahar", rating: 4.9, count: 41, status: "verified", available: true },
  { name: "Sajid Iqbal", category: "Electrician", skills: ["Solar wiring", "Inverter setup"], rate: 1000, exp: 7, area: "Ring Road", rating: 4.6, count: 22, status: "verified", available: true },
  { name: "Waqas Khan", category: "Mason", skills: ["Brickwork", "Plaster", "Tiles"], rate: 700, exp: 15, area: "Charsadda Road", rating: 4.0, count: 11, status: "pending", available: true },
  { name: "Adnan Rauf", category: "Cleaner", skills: ["Deep cleaning", "Office cleaning"], rate: 400, exp: 3, area: "Saddar", rating: 0, count: 0, status: "unverified", available: true },
];

const run = async () => {
  await connectDB();

  for (let i = 0; i < workers.length; i++) {
    const w = workers[i];
    const email = `worker${i + 1}@demo.com`;
    if (await User.findOne({ email })) continue;

    const user = await User.create({
      name: w.name,
      email,
      phone: `0300000${String(1000 + i)}`,
      password: "Worker@123",
      role: "worker",
    });

    await WorkerProfile.create({
      user: user._id,
      category: w.category,
      skills: w.skills,
      bio: `Experienced ${w.category.toLowerCase()} serving Peshawar.`,
      hourlyRate: w.rate,
      experienceYears: w.exp,
      city: "Peshawar",
      area: w.area,
      isAvailable: w.available,
      verificationStatus: w.status,
      ratingAverage: w.rating,
      ratingCount: w.count,
      cnic: w.status === "unverified" ? undefined : `17301-${String(1000000 + i)}-1`,
    });
  }

  console.log("Demo workers created (password: Worker@123)");
  await mongoose.disconnect();
};

run();