

const path   = require('path');
const multer = require('multer');
const fs     = require('fs');

/* ─────────────────────────────────────────
   PROJECT ROOT
   Resolves to: <project-root>/
───────────────────────────────────────── */
const ROOT = path.join(__dirname, '..');



// This map defines where files from different form fields should go.
// It combines all the logic from your separate multer instances.
const fieldToFolderMap = {
    // Profile/Employee fields
    'AadharCard': 'public/Documents/Aadhar',
    'PanCard': 'public/Documents/Pan',
    'Documents' : 'public/Documents/Documents',
    'image': 'public/images', // A generic field for photos/avatars
    
    // ===========================================================
    //  >>>>>>>>>  THIS IS THE ADDED LINE  <<<<<<<<<
    'ProfileImage': 'public/images', // Treat 'ProfileImages' the same as 'image'
    // ===========================================================

    // Exit formalities fields
    'RelievingLetter': 'public/Documents/RelievingLetters',
    'ExperienceCertificate': 'public/Documents/ExperienceCertificates',
    'Form16': 'public/Documents/Form16',
    'S4FinalSettlementDoc': 'public/Documents/S4FinalSettlementDoc',
};

// A fallback directory for any file fields not explicitly defined in the map.
const defaultFolder = 'public/Documents/Miscellaneous';

// The single, universal storage engine for Multer.
const universalStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        try {
            // Get companyName securely from the user's session.
            const companyName = req.session.user.CompanyName;

            // Critical validation: Stop the upload if the user is not logged in.
            if (!companyName) {
                const sessionError = new Error('Company Name not found in session. Please log in again.');
                sessionError.status = 401; // Unauthorized
                return cb(sessionError);
            }

            // Security: Sanitize the company name to create a valid folder name.
            const sanitizedCompanyName = companyName.trim().replace(/[^a-zA-Z0-9-]/g, '_');

            // Dynamic Routing: Look up the file's base folder from our map.
            const baseFolder = fieldToFolderMap[file.fieldname] || defaultFolder;

            // Path Construction: Build the full path, including the company subfolder.
            // e.g., .../project/public/images/YourCompanyName/
            const finalUploadPath = path.join(__dirname, baseFolder, sanitizedCompanyName);

            // Folder Creation: Robustly ensure the directory exists before saving.
            fs.mkdirSync(finalUploadPath, { recursive: true });

            // Success: Pass the final path to Multer.
            cb(null, finalUploadPath);

        } catch (error) {
            console.error("Error in Multer destination function:", error);
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        // Create a unique filename to prevent overwriting.
        const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
        cb(null, uniqueName);
    }
});

// The single, universal Multer instance to be used by all routes.
const upload = multer({
    storage: universalStorage,
    limits: {
        fileSize: 1024 * 1024 * 10 // 10 MB global file size limit
    },
});


module.exports = upload