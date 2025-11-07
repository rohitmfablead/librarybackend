// import User from "../models/User.js";
// import Payment from "../models/Payment.js"; // Make sure Payment model exists
// import bcrypt from "bcryptjs";
// import Admin from "../models/Admin.js";
// import { sendEmail } from "../utils/sendEmail.js";
// const BASE_URL = process.env.BASE_URL || "http://localhost:5000"; // fallback

// export const getUsers = async (req, res) => {
//   try {
//     const users = await User.find();
//     res.json(users);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };

// export const getUser = async (req, res) => {
//   try {
//     const userId = req.params.id;

//     // Fetch user
//     const user = await User.findById(userId);
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     // Fetch payments for this user
//     const payments = await Payment.find({ userId });

//     // Calculate payment summary
//     const paymentSummary = payments.reduce(
//       (summary, p) => {
//         summary.totalPayments += 1;

//         const amount = p.amount || 0;
//         const status = (p.status || "").toLowerCase();

//         if (status === "paid" || status === "completed") {
//           summary.paidCount += 1;
//           summary.totalPaid += amount;
//         } else if (status === "pending") {
//           summary.pendingCount += 1;
//           summary.totalOutstanding += amount;
//         } else if (status === "expired") {
//           summary.expiredCount += 1;
//         }

//         return summary;
//       },
//       {
//         totalPaid: 0,
//         totalOutstanding: 0,
//         paidCount: 0,
//         pendingCount: 0,
//         expiredCount: 0,
//         totalPayments: 0,
//       }
//     );

//     // Return user with payments and summary
//     res.status(200).json({
//       success: true,
//       message: "User fetched successfully",
//       data: {
//         ...user.toObject(),
//         payments,
//         paymentSummary,
//       },
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: err.message || "Failed to fetch user",
//     });
//   }
// };

// export const createUser = async (req, res) => {
//   try {
//     const {
//       name,
//       email,
//       password,
//       phoneNumber,
//       address,
//       birthdate,
//       gender,
//       role,
//       status,
//       avatar,
//     } = req.body;

//     if (!name || !email || !password || !phoneNumber) {
//       return res
//         .status(400)
//         .json({ message: "Name, Email, Password, and Phone are required" });
//     }

//     const existingEmail = await User.findOne({ email });
//     if (existingEmail)
//       return res.status(400).json({ message: "Email already exists" });

//     const existingPhone = await User.findOne({ phoneNumber });
//     if (existingPhone)
//       return res.status(400).json({ message: "Phone number already exists" });

//     // const hashedPassword = await bcrypt.hash(password, 10);
//     const avatarUrl = req.file ? `${BASE_URL}/uploads/${req.file.filename}` : "";

//     const newUser = new User({
//       name,
//       email,
//       phoneNumber,
//       address,
//       birthdate,
//       gender,
//       role: role || "user",  
//       status,
//       avatar: avatarUrl,
//       password: password,
//     });

//     await newUser.save();

//     // --- SEND WELCOME EMAIL ---
//     try {
//       await sendEmail({
//         to: newUser.email,
//         subject: "Welcome to Our System 🎉",
//         text: `Hi ${newUser.name},\n\nYour account has been successfully created!\n\nYour login details:\nEmail: ${newUser.email}\nPassword: (the one you set during registration)\n\nPlease keep your credentials safe.`,
//         html: `<p>Hi <strong>${newUser.name}</strong>,</p>
//                <p>Your account has been successfully created!</p>
//                <p><strong>Login Details:</strong><br/>
//                Email: ${newUser.email}<br/>
//                Password:  ${newUser.password}</p>
//                <p>Please keep your credentials safe.</p>`,
//       });
//       console.log(`✅ Welcome email sent to ${newUser.email}`);
//     } catch (emailErr) {
//       console.error("❌ Failed to send welcome email:", emailErr.message);
//       // You may choose not to fail the user creation because email failed
//     }

//     return res
//       .status(201)
//       .json({ message: "User registered successfully", user: newUser });
//   } catch (err) {
//     console.error("CreateUser error:", err.message, err.stack);
//     return res.status(500).json({ message: "Server error. Please try again." });
//   }
  
// };

// export const updateUser = async (req, res) => {
//   try {
//     const updatedUser = await User.findByIdAndUpdate(
//       req.params.id,
//       req.body,
//       { new: true, runValidators: true } // runValidators ensures schema validation
//     );

//     if (!updatedUser) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     res.status(200).json({
//       success: true,
//       message: "User updated successfully",
//       data: updatedUser,
//     });
//   } catch (err) {
//     res.status(400).json({
//       success: false,
//       message: err.message || "Failed to update user",
//     });
//   }
// };

// export const deleteUser = async (req, res) => {
//   try {
//     const deleted = await User.findByIdAndDelete(req.params.id);
//     if (!deleted) return res.status(404).json({ message: "User not found" });
//     res.json({ message: "User deleted successfully" });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };
// // -------------------- GET PROFILE --------------------

// export const getProfile = async (req, res) => {
//   try {
//     let profile;

//     // Check user role from JWT (req.user.role is set by auth middleware)
//     if (req.user.role === "admin") {
//       profile = await Admin.findById(req.user.id).select("-password");
//     } else {
//       profile = await User.findById(req.user.id).select("-password");
//     }

//     if (!profile) {
//       return res.status(404).json({
//         success: false,
//         message: "Profile not found.",
//       });
//     }

//     res.status(200).json({
//       success: true,
//       message: "Profile fetched successfully.",
//       data: profile,
//     });
//   } catch (err) {
//     console.error("Profile fetch error:", err);
//     res.status(500).json({
//       success: false,
//       message: err.message || "Failed to fetch profile.",
//     });
//   }
// };

// // -------------------- UPDATE PROFILE --------------------
// export const updateProfile = async (req, res) => {
//   try {
//     const { name, email, phoneNumber, address, birthdate, gender } = req.body;
//     const userId = req.user.id;

//     const updateData = { name, email, phoneNumber, address, birthdate, gender };

//     // Handle uploaded file
//     if (req.file) {
//       updateData.avatar = `${BASE_URL}/uploads/${req.file.filename}`; // ✅ full URL
//     }

//     const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
//       new: true,
//       runValidators: true,
//     }).select("-password");

//     if (!updatedUser) {
//       return res.status(404).json({ success: false, message: "User not found" });
//     }

//     res.status(200).json({
//       success: true,
//       message: "Profile updated successfully",
//       data: updatedUser,
//     });
//   } catch (err) {
//     res.status(400).json({ success: false, message: err.message || "Failed to update profile" });
//   }
// };
import User from "../models/User.js";
import Payment from "../models/Payment.js";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import Notification from "../models/Notification.js"; // <-- add this
import { sendEmail } from "../utils/sendEmail.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

// ---------------- GET ALL USERS ----------------
export const getUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---------------- GET SINGLE USER ----------------
export const getUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const payments = await Payment.find({ userId });
    const paymentSummary = payments.reduce(
      (summary, p) => {
        summary.totalPayments += 1;
        const amount = p.amount || 0;
        const status = (p.status || "").toLowerCase();

        if (status === "paid" || status === "completed") {
          summary.paidCount += 1;
          summary.totalPaid += amount;
        } else if (status === "pending") {
          summary.pendingCount += 1;
          summary.totalOutstanding += amount;
        } else if (status === "expired") {
          summary.expiredCount += 1;
        }
        return summary;
      },
      { totalPaid: 0, totalOutstanding: 0, paidCount: 0, pendingCount: 0, expiredCount: 0, totalPayments: 0 }
    );

    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: { ...user.toObject(), payments, paymentSummary },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to fetch user" });
  }
};

// ---------------- CREATE USER ----------------
export const createUser = async (req, res) => {
  try {
    const { name, email, password, phoneNumber, address, birthdate, gender, role, status } = req.body;

    if (!name || !email || !password || !phoneNumber)
      return res.status(400).json({ message: "Name, Email, Password, and Phone are required" });

    const existingEmail = await User.findOne({ email });
    if (existingEmail) return res.status(400).json({ message: "Email already exists" });

    const existingPhone = await User.findOne({ phoneNumber });
    if (existingPhone) return res.status(400).json({ message: "Phone number already exists" });

    const avatarUrl = req.file ? `${BASE_URL}/uploads/${req.file.filename}` : "";

    const newUser = new User({
      name,
      email,
      phoneNumber,
      address,
      birthdate,
      gender,
      role: role || "user",
      status,
      avatar: avatarUrl,
      password,
    });

    await newUser.save();

    // --- SEND WELCOME EMAIL ---
    try {
      await sendEmail({
        to: newUser.email,
        subject: "Welcome to Our System 🎉",
        text: `Hi ${newUser.name}, your account has been created.`,
        html: `<p>Hi <strong>${newUser.name}</strong>,</p><p>Your account has been successfully created!</p>`,
      });
    } catch (emailErr) {
      console.error("❌ Failed to send welcome email:", emailErr.message);
    }

    // --- CREATE NOTIFICATION ---
    await Notification.create({
      title: "New User Created",
      message: `User "${newUser.name}" has been registered.`,
      type: "user",
    });

    res.status(201).json({ message: "User registered successfully", user: newUser });
  } catch (err) {
    console.error("CreateUser error:", err.message, err.stack);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
};

// ---------------- UPDATE USER ----------------
export const updateUser = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updatedUser) return res.status(404).json({ success: false, message: "User not found" });

    // --- CREATE NOTIFICATION ---
    await Notification.create({
      title: "User Updated",
      message: `User "${updatedUser.name}" profile has been updated.`,
      type: "user",
    });

    res.status(200).json({ success: true, message: "User updated successfully", data: updatedUser });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || "Failed to update user" });
  }
};

// ---------------- DELETE USER ----------------
export const deleteUser = async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found" });

    // --- CREATE NOTIFICATION ---
    await Notification.create({
      title: "User Deleted",
      message: `User "${deleted.name}" has been deleted.`,
      type: "user",
    });

    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---------------- GET PROFILE ----------------
export const getProfile = async (req, res) => {
  try {
    let profile;
    if (req.user.role === "admin") profile = await Admin.findById(req.user.id).select("-password");
    else profile = await User.findById(req.user.id).select("-password");

    if (!profile) return res.status(404).json({ success: false, message: "Profile not found." });

    res.status(200).json({ success: true, message: "Profile fetched successfully", data: profile });
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(500).json({ success: false, message: err.message || "Failed to fetch profile." });
  }
};

// ---------------- UPDATE PROFILE ----------------
export const updateProfile = async (req, res) => {
  try {
    const { name, email, phoneNumber, address, birthdate, gender } = req.body;
    const userId = req.user.id;
    const updateData = { name, email, phoneNumber, address, birthdate, gender };

    if (req.file) updateData.avatar = `${BASE_URL}/uploads/${req.file.filename}`;

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true, runValidators: true }).select("-password");
    if (!updatedUser) return res.status(404).json({ success: false, message: "User not found" });

    // --- CREATE NOTIFICATION ---
    await Notification.create({
      title: "Profile Updated",
      message: `User "${updatedUser.name}" has updated their profile.`,
      type: "user",
      user: userId,
    });

    res.status(200).json({ success: true, message: "Profile updated successfully", data: updatedUser });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || "Failed to update profile" });
  }
};
