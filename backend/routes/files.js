const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const File = require('../models/File');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// POST /files/upload — protected
router.post('/upload', protect, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
      const uniqueId = uuidv4();

      const fileDoc = await File.create({
        originalName: req.file.originalname,
        storedName: req.file.filename,
        path: req.file.path,
        mimeType: req.file.mimetype,
        size: req.file.size,
        uniqueId,
        userId: req.user._id,
      });

      const downloadUrl = `${req.protocol}://${req.get('host')}/files/${uniqueId}`;

      res.status(201).json({
        message: 'File uploaded successfully.',
        file: {
          id: fileDoc.uniqueId,
          originalName: fileDoc.originalName,
          size: fileDoc.size,
          mimeType: fileDoc.mimeType,
          downloadUrl,
          uploadedAt: fileDoc.createdAt,
        },
      });
    } catch (err) {
      res.status(500).json({ error: 'File upload failed. Please try again.' });
    }
  });
});

// GET /files/:id — public download
router.get('/:id', async (req, res) => {
  try {
    const file = await File.findOne({ uniqueId: req.params.id });

    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    file.downloadCount += 1;
    await file.save();

    const absolutePath = path.resolve(file.path);
    res.download(absolutePath, file.originalName);
  } catch (err) {
    res.status(500).json({ error: 'Could not retrieve file.' });
  }
});

// GET /files — list user's own files (protected)
router.get('/', protect, async (req, res) => {
  try {
    const files = await File.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-path -storedName -userId');

    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch files.' });
  }
});

module.exports = router;
