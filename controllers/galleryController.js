import Gallery from "../models/Gallery.js";
const BASE_URL = process.env.BASE_URL || "http://localhost:5000"; // fallback

// ✅ Create new gallery (Admin only)
export const createGallery = async (req, res) => {
    try {
      const { title, description } = req.body;
  
      if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied. Admins only." });
      }
  
      const mainImage = req.files.mainImage ? `${BASE_URL}/${req.files.mainImage[0].path}` : null;
      const images = req.files.images ? req.files.images.map(file => `${BASE_URL}/${file.path}`) : [];
  
      if (!mainImage) {
        return res.status(400).json({ message: "Main image is required" });
      }
  
      const newGallery = new Gallery({
        title,
        description,
        mainImage,
        images,
        createdBy: req.user._id,
      });
  
      const savedGallery = await newGallery.save();
      res.status(201).json(savedGallery);
    } catch (error) {
      res.status(500).json({ message: "Error creating gallery", error: error.message });
    }
  };
  
  

// ✅ Get all galleries (Public)
export const getAllGalleries = async (req, res) => {
    try {
      const galleries = await Gallery.find()
        .sort({ createdAt: -1 })
        .populate("createdBy", "name email");
  
      if (galleries.length === 0) {
        return res.status(200).json({
          success: true,
          message: "No galleries found.",
          data: [],
        });
      }
  
      res.status(200).json({
        success: true,
        message: "Galleries fetched successfully.",
        data: galleries,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "An error occurred while fetching galleries.",
        error: error.message,
      });
    }
  };
  

// ✅ Get single gallery by ID
export const getGalleryById = async (req, res) => {
  try {
    const gallery = await Gallery.findById(req.params.id).populate("createdBy", "name email");
    if (!gallery) return res.status(404).json({ message: "Gallery not found" });
    res.status(200).json(gallery);
  } catch (error) {
    res.status(500).json({ message: "Error fetching gallery", error: error.message });
  }
};

// ✅ Delete gallery (Admin only)
export const deleteGallery = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const gallery = await Gallery.findByIdAndDelete(req.params.id);
    if (!gallery) return res.status(404).json({ message: "Gallery not found" });

    res.status(200).json({ message: "Gallery deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting gallery", error: error.message });
  }
};
