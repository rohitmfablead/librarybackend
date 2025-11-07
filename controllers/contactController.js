import contactData from "../models/contactModel.js";

// GET contact + timings
export const getContact = (req, res) => {
  res.json(contactData);
};

// UPDATE contact info
export const updateContact = (req, res) => {
  const { address, phone, email } = req.body;
  if (address !== undefined) contactData.contact.address = address;
  if (phone !== undefined) contactData.contact.phone = phone;
  if (email !== undefined) contactData.contact.email = email;
  res.json({ message: "Contact updated", contact: contactData.contact });
};

// UPDATE timings
export const updateHours = (req, res) => {
  const { day } = req.params;
  const { hours } = req.body;
  const index = contactData.opening_hours.findIndex(
    (d) => d.day.toLowerCase() === day.toLowerCase()
  );
  if (index !== -1) {
    contactData.opening_hours[index].hours = hours;
    res.json({ message: `${day} hours updated`, opening_hours: contactData.opening_hours });
  } else {
    res.status(400).json({ message: "Invalid day" });
  }
};

// DELETE all contact info
export const deleteContact = (req, res) => {
  contactData.contact = {};
  contactData.opening_hours = [];
  res.json({ message: "Contact info and timings deleted" });
};
