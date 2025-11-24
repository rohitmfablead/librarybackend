// import Gallery from "../models/Gallery.js";
// const BASE_URL = process.env.BASE_URL || "http://localhost:5000"; // fallback

// // ✅ Create new gallery (Admin only)
// export const createGallery = async (req, res) => {
//     try {
//       const { title, description } = req.body;
  
//       if (!req.user || req.user.role !== "admin") {
//         return res.status(403).json({ message: "Access denied. Admins only." });
//       }
  
//       const mainImage = req.files.mainImage ? `${BASE_URL}/${req.files.mainImage[0].path}` : null;
//       const images = req.files.images ? req.files.images.map(file => `${BASE_URL}/${file.path}`) : [];
  
//       if (!mainImage) {
//         return res.status(400).json({ message: "Main image is required" });
//       }
  
//       const newGallery = new Gallery({
//         title,
//         description,
//         mainImage,
//         images,
//         createdBy: req.user._id,
//       });
  
//       const savedGallery = await newGallery.save();
//       res.status(201).json(savedGallery);
//     } catch (error) {
//       res.status(500).json({ message: "Error creating gallery", error: error.message });
//     }
//   };
  
  

// // ✅ Get all galleries (Public)
// export const getAllGalleries = async (req, res) => {
//     try {
//       const galleries = await Gallery.find()
//         .sort({ createdAt: -1 })
//         .populate("createdBy", "name email");
  
//       if (galleries.length === 0) {
//         return res.status(200).json({
//           success: true,
//           message: "No galleries found.",
//           data: [],
//         });
//       }
  
//       res.status(200).json({
//         success: true,
//         message: "Galleries fetched successfully.",
//         data: galleries,
//       });
//     } catch (error) {
//       res.status(500).json({
//         success: false,
//         message: "An error occurred while fetching galleries.",
//         error: error.message,
//       });
//     }
//   };
  

// // ✅ Get single gallery by ID
// export const getGalleryById = async (req, res) => {
//   try {
//     const gallery = await Gallery.findById(req.params.id).populate("createdBy", "name email");
//     if (!gallery) return res.status(404).json({ message: "Gallery not found" });
//     res.status(200).json(gallery);
//   } catch (error) {
//     res.status(500).json({ message: "Error fetching gallery", error: error.message });
//   }
// };

// // ✅ Delete gallery (Admin only)
// export const deleteGallery = async (req, res) => {
//   try {
//     if (!req.user || req.user.role !== "admin") {
//       return res.status(403).json({ message: "Access denied. Admins only." });
//     }

//     const gallery = await Gallery.findByIdAndDelete(req.params.id);
//     if (!gallery) return res.status(404).json({ message: "Gallery not found" });

//     res.status(200).json({ message: "Gallery deleted successfully" });
//   } catch (error) {
//     res.status(500).json({ message: "Error deleting gallery", error: error.message });
//   }
// };
import fs from "fs";
import path from "path";
import Gallery from "../models/Gallery.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

/**
 * Helper: Convert a full file URL (http://host/uploads/xxx.jpg) to disk path and delete it.
 * Returns true if file deleted, false otherwise.
 */
function deleteFileByUrl(fileUrl) {
  try {
    if (!fileUrl) return false;
    // If fileUrl isn't a full URL, skip
    const url = new URL(fileUrl);
    const urlPath = url.pathname; // e.g. /uploads/abc.jpg
    const filepath = path.join(process.cwd(), urlPath);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
      return true;
    }
    return false;
  } catch (err) {
    // invalid URL or other error
    return false;
  }
}

// Create new gallery (Admin)
export const createGallery = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    // Expect req.files.mainImage (array) and req.files.images (array)
    const mainImage = req.files?.mainImage?.[0]
      ? `${BASE_URL}/${req.files.mainImage[0].path}`
      : null;
    const images = req.files?.images
      ? req.files.images.map((f) => `${BASE_URL}/${f.path}`)
      : [];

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
    res.status(201).json({ success: true, data: savedGallery });
  } catch (error) {
    console.error("createGallery error:", error);
    res.status(500).json({ success: false, message: "Error creating gallery", error: error.message });
  }
};

// Get all galleries (Public)
export const getAllGalleries = async (req, res) => {
  try {
    const galleries = await Gallery.find()
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      message: "Galleries fetched successfully.",
      data: galleries,
    });
  } catch (error) {
    console.error("getAllGalleries error:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while fetching galleries.",
      error: error.message,
    });
  }
};

// Get single gallery by ID (Public)
export const getGalleryById = async (req, res) => {
  try {
    const gallery = await Gallery.findById(req.params.id).populate("createdBy", "name email");
    if (!gallery) return res.status(404).json({ success: false, message: "Gallery not found" });
    res.status(200).json({ success: true, data: gallery });
  } catch (error) {
    console.error("getGalleryById error:", error);
    res.status(500).json({ success: false, message: "Error fetching gallery", error: error.message });
  }
};

// Update gallery (Admin)
// Accepts: title, description, removeImages (array or JSON string), uploaded files: mainImage, images
export const updateGallery = async (req, res) => {
  try {
    const galleryId = req.params.id;
    const { title, description } = req.body;

    // normalize removeImages into array
    let removeImages = [];
    if (req.body.removeImages) {
      if (Array.isArray(req.body.removeImages)) {
        removeImages = req.body.removeImages;
      } else {
        // could be JSON string or single value
        try {
          const parsed = JSON.parse(req.body.removeImages);
          removeImages = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          removeImages = [req.body.removeImages];
        }
      }
    }

    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const gallery = await Gallery.findById(galleryId);
    if (!gallery) {
      return res.status(404).json({ message: "Gallery not found" });
    }

    // 1) Remove requested images (disk + gallery.images)
    if (removeImages.length > 0) {
      for (const url of removeImages) {
        deleteFileByUrl(url);
      }
      gallery.images = (gallery.images || []).filter((u) => !removeImages.includes(u));
      if (removeImages.includes(gallery.mainImage)) {
        gallery.mainImage = null;
      }
    }

    // 2) Handle new uploads (req.files)
    const newImages = [];
    if (req.files) {
      if (req.files.images && Array.isArray(req.files.images)) {
        req.files.images.forEach((file) => {
          newImages.push(`${BASE_URL}/${file.path}`);
        });
      }
      if (req.files.mainImage && Array.isArray(req.files.mainImage) && req.files.mainImage[0]) {
        const mainUrl = `${BASE_URL}/${req.files.mainImage[0].path}`;
        gallery.mainImage = mainUrl;
        // optionally include main image in images array (at front)
        newImages.unshift(mainUrl);
      }
    }

    // Append newImages avoiding duplicates
    gallery.images = Array.from(new Set([...(gallery.images || []), ...newImages]));

    // 3) Update title/description
    if (typeof title === "string") gallery.title = title;
    if (typeof description === "string") gallery.description = description;

    // 4) Ensure mainImage exists if possible
    if (!gallery.mainImage && gallery.images && gallery.images.length > 0) {
      gallery.mainImage = gallery.images[0];
    }

    const updated = await gallery.save();
    res.status(200).json({
      success: true,
      message: "Gallery updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("updateGallery error:", error);
    res.status(500).json({ success: false, message: "Error updating gallery", error: error.message });
  }
};

// Delete gallery (Admin)
export const deleteGallery = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const gallery = await Gallery.findById(req.params.id);
    if (!gallery) return res.status(404).json({ message: "Gallery not found" });

    // delete files from disk
    if (gallery.mainImage) deleteFileByUrl(gallery.mainImage);
    if (gallery.images && gallery.images.length > 0) {
      gallery.images.forEach((url) => deleteFileByUrl(url));
    }

    await Gallery.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Gallery deleted successfully" });
  } catch (error) {
    console.error("deleteGallery error:", error);
    res.status(500).json({ success: false, message: "Error deleting gallery", error: error.message });
  }
};

