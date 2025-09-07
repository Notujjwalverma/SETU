import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertComplaintSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "server", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const upload = multer({
  dest: uploadsDir,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max file size
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.fieldname === "image") {
      if (file.mimetype.startsWith("image/")) {
        cb(null, true);
      } else {
        cb(new Error("Only image files are allowed for image field"));
      }
    } else if (file.fieldname === "video") {
      if (file.mimetype.startsWith("video/")) {
        cb(null, true);
      } else {
        cb(new Error("Only video files are allowed for video field"));
      }
    } else {
      cb(new Error("Invalid field name"));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve static files from uploads directory
  app.use("/uploads", express.static(uploadsDir));

  // POST /api/complaints - Submit a new complaint
  app.post(
    "/api/complaints",
    upload.fields([
      { name: "image", maxCount: 1 },
      { name: "video", maxCount: 1 },
    ]),
    async (req, res) => {
      try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
        
        // Parse and validate complaint data
        const complaintData = {
          title: req.body.title,
          description: req.body.description,
          category: req.body.category,
          address: req.body.address,
          latitude: req.body.latitude || undefined,
          longitude: req.body.longitude || undefined,
          imagePath: files?.image?.[0]?.filename,
          videoPath: files?.video?.[0]?.filename,
        };

        const validatedData = insertComplaintSchema.parse(complaintData);
        
        // Create complaint
        const complaint = await storage.createComplaint(validatedData);
        
        res.status(201).json({
          success: true,
          complaintId: complaint.complaintId,
          message: "Complaint submitted successfully",
        });
      } catch (error) {
        console.error("Error creating complaint:", error);
        
        if (error instanceof Error && error.name === "ZodError") {
          res.status(400).json({
            success: false,
            message: "Invalid complaint data",
            errors: error.message,
          });
        } else {
          res.status(500).json({
            success: false,
            message: "Internal server error",
          });
        }
      }
    }
  );

  // GET /api/complaints/:complaintId - Get complaint details
  app.get("/api/complaints/:complaintId", async (req, res) => {
    try {
      const { complaintId } = req.params;
      
      const complaint = await storage.getComplaint(complaintId);
      
      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found",
        });
      }
      
      const statusHistory = await storage.getStatusHistory(complaintId);
      
      res.json({
        success: true,
        complaint: {
          ...complaint,
          imageUrl: complaint.imagePath ? `/uploads/${complaint.imagePath}` : null,
          videoUrl: complaint.videoPath ? `/uploads/${complaint.videoPath}` : null,
        },
        statusHistory,
      });
    } catch (error) {
      console.error("Error fetching complaint:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // GET /api/complaints - Get all complaints (for admin use)
  app.get("/api/complaints", async (req, res) => {
    try {
      const { category, status, limit, offset } = req.query;
      
      const options = {
        category: category as string | undefined,
        status: status as string | undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      };
      
      const complaints = await storage.getAllComplaints(options);
      
      const complaintsWithUrls = complaints.map(complaint => ({
        ...complaint,
        imageUrl: complaint.imagePath ? `/uploads/${complaint.imagePath}` : null,
        videoUrl: complaint.videoPath ? `/uploads/${complaint.videoPath}` : null,
      }));
      
      res.json({
        success: true,
        complaints: complaintsWithUrls,
        total: complaintsWithUrls.length,
      });
    } catch (error) {
      console.error("Error fetching complaints:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
