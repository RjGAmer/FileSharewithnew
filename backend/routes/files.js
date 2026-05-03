const express = require('express');
const fs = require('fs');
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
      let errorMessage = err.message;
      if (err.code === 'LIMIT_FILE_SIZE' || err.message.includes('too large')) {
        errorMessage = 'File is too large. Please compress it as ZIP or TAR and try again.';
      }
      return res.status(400).json({ error: errorMessage });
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

      const downloadUrl = `${req.protocol}://${req.get('host')}/api/files/${uniqueId}`;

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

    const absolutePath = path.isAbsolute(file.path)
      ? file.path
      : path.join(__dirname, '..', file.path);

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: 'File not found on disk.' });
    }

    file.downloadCount += 1;
    await file.save();

    res.download(absolutePath, file.originalName, (err) => {
      if (err) {
        console.error('Download error:', err);
        if (!res.headersSent) {
          return res.status(500).json({ error: 'Could not download file.' });
        }
      }
    });
  } catch (err) {
    console.error('Download route error:', err);
    res.status(500).json({ error: 'Could not retrieve file.' });
  }
});

// DELETE /files/:id — delete a user's file
router.delete('/:id', protect, async (req, res) => {
  try {
    const file = await File.findOne({ uniqueId: req.params.id, userId: req.user._id });

    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const absolutePath = path.isAbsolute(file.path)
      ? file.path
      : path.join(__dirname, '..', file.path);

    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    await file.deleteOne();

    res.json({ message: 'File deleted successfully.' });
  } catch (err) {
    console.error('Delete route error:', err);
    res.status(500).json({ error: 'Could not delete file.' });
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
