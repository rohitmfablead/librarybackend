import LibraryMain from "../models/libraryMainModel.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

// ✅ GET all sections
export const getLibraryMain = async (req, res) => {
  try {
    const data = await LibraryMain.find().sort({ createdAt: -1 });

    const formattedData = data.map((item) => ({
      _id: item._id,
      title: item.title,
      description: item.description,
      images: item.images.map((img) => `${BASE_URL}${img}`), // prepend BASE_URL
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    res.json(formattedData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ ADD section
export const addLibraryMain = async (req, res) => {
  try {
    const { title, description } = req.body;
    const file = req.file;

    if (!title || !description || !file) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const imagePath = `/uploads/library/${file.filename}`;
    const newSection = await LibraryMain.create({ title, description, images: [imagePath] });

    const formattedSection = {
      ...newSection.toObject(),
      images: newSection.images.map((img) => `${BASE_URL}${img}`),
    };

    res.status(201).json({ message: "Section added", data: formattedSection });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ UPDATE section
export const updateLibraryMain = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;
    const file = req.file;

    const updatedData = { title, description };
    if (file) {
      updatedData.images = [`/uploads/library/${file.filename}`];
    }

    const updated = await LibraryMain.findByIdAndUpdate(id, updatedData, { new: true });
    if (!updated) return res.status(404).json({ message: "Section not found" });

    const formattedUpdated = {
      ...updated.toObject(),
      images: updated.images.map((img) => `${BASE_URL}${img}`),
    };

    res.json({ message: "Section updated", data: formattedUpdated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ DELETE section
export const deleteLibraryMain = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await LibraryMain.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Section not found" });

    const formattedDeleted = {
      ...deleted.toObject(),
      images: deleted.images.map((img) => `${BASE_URL}${img}`),
    };

    res.json({ message: "Section deleted", data: formattedDeleted });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
