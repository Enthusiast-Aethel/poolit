import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configure storage for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../../uploads/avatars");
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with UUID and original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  },
});

// File filter for image validation
const avatarFileFilter = (req, file, cb) => {
  const allowedMimeTypes = /jpeg|jpg|png|webp/i;
  const extname = allowedMimeTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedMimeTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error("Only image files (jpeg, png, webp) are allowed"));
};

// Multer middleware configuration
const multerInstance = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB limit
  },
});

// Wrapper to handle multer errors and pass them to Express error middleware
const handleMulterError = (req, res, next) => {
  if (req.fileValidationError) {
    return next(new Error(req.fileValidationError));
  }
  next();
};

// Export wrapped multer methods that properly handle errors
export const uploadAvatar = {
  single: (fieldName) => (req, res, next) => {
    const upload = multerInstance.single(fieldName);
    upload(req, res, (err) => {
      if (err) {
        // Pass multer errors to Express error handling middleware
        return next(err);
      }
      handleMulterError(req, res, next);
    });
  },
  array: (fieldName, maxCount) => (req, res, next) => {
    const upload = multerInstance.array(fieldName, maxCount);
    upload(req, res, (err) => {
      if (err) {
        return next(err);
      }
      handleMulterError(req, res, next);
    });
  },
  fields: (fields) => (req, res, next) => {
    const upload = multerInstance.fields(fields);
    upload(req, res, (err) => {
      if (err) {
        return next(err);
      }
      handleMulterError(req, res, next);
    });
  },
};

// Delete old avatar file if it exists
export const deleteAvatarFile = (avatarUrl) => {
  if (!avatarUrl) return;

  // In production, this could be Cloudinary/S3. For local storage, delete from disk
  if (avatarUrl.startsWith("/uploads/avatars/")) {
    const filePath = path.join(__dirname, "../../", avatarUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};