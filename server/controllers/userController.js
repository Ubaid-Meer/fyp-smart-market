import User from "../models/User.js";
import bcrypt from "bcryptjs";

import generateToken from "../utils/generateToken.js";

const sendAuthResponse = (user, statusCode, res) => {
  res.status(statusCode).json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
};

// POST /api/users/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (role && !["client", "worker"].includes(role)) {
      return res.status(400).json({
        message: "Role must be client or worker"
      });
    }

    const cleanEmail = String(email).toLowerCase().trim();

    const exists = await User.findOne({ email: cleanEmail });

    if (exists) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: cleanEmail,
      phone,
      password: hashedPassword,
      role
    });

    sendAuthResponse(user, 201, res);

  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");

      return res.status(400).json({ message });
    }

    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/users/login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({
      email: String(email).toLowerCase().trim(),
    }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Your account is deactivated" });
    }

    sendAuthResponse(user, 200, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/users/me  (protected)
export const getMe = async (req, res) => {
  res.json({ user: req.user });
};