import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertComplaintSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";
import session from "express-session";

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

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    user?: {
      id: string;
      username: string;
      role: string;
      name?: string;
      department?: string;
    };
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'setu-jharkhand-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Authentication middleware
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (req.session?.user) {
      req.user = req.session.user;
      next();
    } else {
      res.status(401).json({ success: false, message: "Authentication required" });
    }
  };

  // Admin middleware
  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (req.session?.user?.role === 'admin') {
      req.user = req.session.user;
      next();
    } else {
      res.status(403).json({ success: false, message: "Admin access required" });
    }
  };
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

  // Admin Authentication Routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required",
        });
      }
      
      const user = await storage.authenticateUser(username, password);
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }
      
      // Store user in session
      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        department: user.department,
      };
      
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          name: user.name,
          department: user.department,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Could not log out",
        });
      }
      res.json({
        success: true,
        message: "Logged out successfully",
      });
    });
  });

  app.get("/api/auth/me", requireAuth, (req, res) => {
    res.json({
      success: true,
      user: req.user,
    });
  });

  // PUT /api/complaints/:complaintId/status - Update complaint status (admin only)
  app.put("/api/complaints/:complaintId/status", requireAdmin, async (req, res) => {
    try {
      const { complaintId } = req.params;
      const { status } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          message: "Status is required",
        });
      }
      
      const validStatuses = ["Reported", "Verified", "Assigned", "Resolved"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }
      
      const complaint = await storage.getComplaint(complaintId);
      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found",
        });
      }
      
      await storage.updateComplaintStatus(complaintId, status, req.user.id);
      
      res.json({
        success: true,
        message: "Status updated successfully",
      });
    } catch (error) {
      console.error("Error updating status:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // GET /api/complaints - Get all complaints (for admin use)
  app.get("/api/complaints", requireAdmin, async (req, res) => {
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
