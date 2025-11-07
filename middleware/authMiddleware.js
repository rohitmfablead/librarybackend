import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import User from "../models/User.js";

export const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  console.log("token: ", token);
  
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role === "admin") {
      const admin = await Admin.findById(decoded.id);
      if (!admin) return res.status(401).json({ message: "Unauthorized" });
      req.user = admin;
      req.role = "admin";
    } else if (decoded.role === "user") {
      const user = await User.findById(decoded.id);
      if (!user) return res.status(401).json({ message: "Unauthorized" });
      req.user = user;
      req.role = "user";
    } else {
      return res.status(401).json({ message: "Unauthorized" });
    }

    next();
  } catch (err) {
    res.status(401).json({ message: "Unauthorized" });
  }
};

// Optional: restrict to admin only
export const adminOnly = (req, res, next) => {
  if (req.role !== "admin")
    return res.status(403).json({ message: "Admin only" });
  next();
};
