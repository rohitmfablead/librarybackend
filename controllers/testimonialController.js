import Testimonial from "../models/Testimonial.js";

const BASE_URL = "http://localhost:5000";

// ✅ GET all testimonials
export const getTestimonials = async (req, res) => {
  try {
    const testimonials = await Testimonial.find().sort({ createdAt: -1 });

    // Prevent double BASE_URL
    const formatted = testimonials.map((t) => ({
      ...t._doc,
      avatar:
        t.avatar && !t.avatar.startsWith("http")
          ? `${BASE_URL}${t.avatar}`
          : t.avatar || "",
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// ✅ CREATE testimonial (Admin only)
export const createTestimonial = async (req, res) => {
  try {
    const { name, role, message } = req.body;
    const avatar = req.file
      ? `${BASE_URL}/uploads/testimonials/${req.file.filename}`
      : "";

    const testimonial = new Testimonial({ name, role, message, avatar });
    await testimonial.save();

    res.status(201).json({ message: "Testimonial created", testimonial });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// ✅ UPDATE testimonial (Admin only)
export const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, message } = req.body;

    const updateData = { name, role, message };

    if (req.file) {
      updateData.avatar = `${BASE_URL}/uploads/testimonials/${req.file.filename}`;
    }

    const testimonial = await Testimonial.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!testimonial)
      return res.status(404).json({ message: "Testimonial not found" });

    res.json({ message: "Testimonial updated", testimonial });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// ✅ DELETE testimonial (Admin only)
export const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const testimonial = await Testimonial.findByIdAndDelete(id);
    if (!testimonial)
      return res.status(404).json({ message: "Testimonial not found" });
    res.json({ message: "Testimonial deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};
