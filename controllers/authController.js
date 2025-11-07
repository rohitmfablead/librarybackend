import Admin from "../models/Admin.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Unified login
export const login = async (req, res) => {
  console.log("Login request received", req.body);
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/Username and password are required.",
      });
    }

    // ----- Admin Login -----
    const admin = await Admin.findOne({
      username: { $regex: new RegExp(`^${emailOrUsername}$`, "i") },
    });
    console.log("associated admin", admin);
    if (admin) {
      const isMatch = admin.password;
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message:
            "Invalid credentials. Please check your username and password.",
        });
      }

      const token = jwt.sign(
        { id: admin._id, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
      );

      return res.status(200).json({
        success: true,
        message: "Admin logged in successfully.",
        data: {
          id: admin._id,
          role: "admin",
          username: admin.username,
          token,
        },
      });
    }

    // ----- User Login -----
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${emailOrUsername}$`, "i") },
    });

    if (user) {
      const isMatch = user.password
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials. Please check your email and password.",
        });
      }

      const token = jwt.sign(
        { id: user._id, role: "user" },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
      );

      return res.status(200).json({
        success: true,
        message: "User logged in successfully.",
        data: {
          id: user._id,
          role: "user",
          name: user.name,
          email: user.email,
          token,
        },
      });
    }

    return res.status(404).json({
      success: false,
      message: "No user found. Please check your credentials.",
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again later.",
    });
  }
};

// Create initial admin (run once)
export const createAdmin = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res
        .status(400)
        .json({ message: "Username and password required." });

    const existing = await Admin.findOne({ username });
    if (existing)
      return res
        .status(400)
        .json({ message: "Admin with this username already exists." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = new Admin({ username, password: hashedPassword });
    await newAdmin.save();

    return res.status(201).json({ message: "Admin created successfully." });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Server error. Please try again later." });
  }
};
