import Feature from "../models/Feature.js";

// GET all features
export const getFeatures = async (req, res) => {
  try {
    const features = await Feature.find().sort({ createdAt: -1 });
    res.json(features);
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// CREATE a new feature (Admin only)
// CREATE a new feature (Admin only)
export const createFeature = async (req, res) => {
  try {
    const { title, description } = req.body;
    let icon = "";

    if (req.file) {
      icon = `${process.env.BASE_URL || "http://localhost:5000"}/uploads/features/${req.file.filename}`;
    }

    const feature = new Feature({ title, description, icon });
    await feature.save();
    res.status(201).json({ message: "Feature created", feature });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// UPDATE a feature
export const updateFeature = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;
    let updateData = { title, description };

    if (req.file) {
      updateData.icon = `${process.env.BASE_URL || "http://localhost:5000"}/uploads/features/${req.file.filename}`;
    }

    const feature = await Feature.findByIdAndUpdate(id, updateData, { new: true });
    if (!feature) return res.status(404).json({ message: "Feature not found" });
    res.json({ message: "Feature updated", feature });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};


// DELETE a feature by ID (Admin only)
export const deleteFeature = async (req, res) => {
  try {
    const { id } = req.params;
    const feature = await Feature.findByIdAndDelete(id);
    if (!feature) return res.status(404).json({ message: "Feature not found" });
    res.json({ message: "Feature deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};
