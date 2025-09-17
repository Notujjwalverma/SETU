import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertComplaintSchema, insertStaffSchema, insertAssignmentSchema, insertOtpVerificationSchema } from "@shared/schema";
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
          reporterName: req.body.reporterName,
          reporterPhone: req.body.reporterPhone,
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
        name: user.name || undefined,
        department: user.department || undefined,
      };
      
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          name: user.name || undefined,
          department: user.department || undefined,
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

  // Staff Management Routes
  
  // GET /api/staff - Get all staff
  app.get("/api/staff", requireAdmin, async (req, res) => {
    try {
      const staff = await storage.getAllStaff();
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error fetching staff:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // POST /api/staff - Create new staff member
  app.post("/api/staff", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertStaffSchema.parse(req.body);
      const staff = await storage.createStaff(validatedData);
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error creating staff:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create staff member",
      });
    }
  });

  // PUT /api/staff/:id - Update staff member
  app.put("/api/staff/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const staff = await storage.updateStaff(id, updates);
      if (!staff) {
        return res.status(404).json({
          success: false,
          message: "Staff member not found",
        });
      }
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error updating staff:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update staff member",
      });
    }
  });

  // DELETE /api/staff/:id - Deactivate staff member
  app.delete("/api/staff/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteStaff(id);
      if (!success) {
        return res.status(404).json({
          success: false,
          message: "Staff member not found",
        });
      }
      res.json({ success: true, message: "Staff member deactivated" });
    } catch (error) {
      console.error("Error deleting staff:", error);
      res.status(500).json({
        success: false,
        message: "Failed to deactivate staff member",
      });
    }
  });

  // POST /api/assignments - Assign complaint to staff
  app.post("/api/assignments", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertAssignmentSchema.parse(req.body);
      const assignment = await storage.assignComplaintToStaff({
        ...validatedData,
        assignedBy: req.user.id,
      });
      res.json({ success: true, assignment });
    } catch (error) {
      console.error("Error creating assignment:", error);
      res.status(500).json({
        success: false,
        message: "Failed to assign complaint",
      });
    }
  });

  // GET /api/export/daily - Export daily complaint data
  app.get("/api/export/daily", requireAdmin, async (req, res) => {
    try {
      const { date } = req.query;
      const targetDate = date ? new Date(date as string) : new Date();
      const dateString = targetDate.toISOString().split('T')[0];
      
      const complaints = await storage.getAllComplaints({ date: dateString });
      
      res.json({
        success: true,
        data: {
          date: dateString,
          totalComplaints: complaints.length,
          complaints: complaints.map(c => ({
            complaintId: c.complaintId,
            title: c.title,
            category: c.category,
            status: c.status,
            address: c.address,
            createdAt: c.createdAt,
          })),
        },
      });
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({
        success: false,
        message: "Failed to export data",
      });
    }
  });

  // WhatsApp Integration Routes
  
  // POST /api/whatsapp/webhook - Handle WhatsApp webhook
  app.post("/api/whatsapp/webhook", async (req, res) => {
    try {
      const { phoneNumber, message } = req.body;
      
      // Create WhatsApp request record
      await storage.createWhatsAppRequest({
        phoneNumber,
        message,
        requestType: 'complaint', // Default to complaint
        status: 'pending',
      });
      
      res.json({ success: true, message: "Request received" });
    } catch (error) {
      console.error("Error processing WhatsApp webhook:", error);
      res.status(500).json({
        success: false,
        message: "Failed to process request",
      });
    }
  });

  // GET /api/whatsapp/requests - Get WhatsApp requests
  app.get("/api/whatsapp/requests", requireAdmin, async (req, res) => {
    try {
      const { status } = req.query;
      const requests = await storage.getWhatsAppRequests(status as string);
      res.json({ success: true, requests });
    } catch (error) {
      console.error("Error fetching WhatsApp requests:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Staff Management Routes
  app.get("/api/staff", requireAdmin, async (req, res) => {
    try {
      const staff = await storage.getAllStaff();
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error fetching staff:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  app.post("/api/staff", requireAdmin, async (req, res) => {
    try {
      const { name, email, phone, department, role, assignedArea } = req.body;
      
      if (!name || !email || !department) {
        return res.status(400).json({
          success: false,
          message: "Name, email, and department are required",
        });
      }
      
      const staff = await storage.createStaff({
        name,
        email,
        phone: phone || null,
        department,
        role: role || "field_staff",
        assignedArea: assignedArea || null,
      });
      
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error creating staff:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  app.put("/api/staff/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const staff = await storage.updateStaff(id, updates);
      
      if (!staff) {
        return res.status(404).json({ success: false, message: "Staff not found" });
      }
      
      res.json({ success: true, staff });
    } catch (error) {
      console.error("Error updating staff:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  app.delete("/api/staff/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteStaff(id);
      
      if (!success) {
        return res.status(404).json({ success: false, message: "Staff not found" });
      }
      
      res.json({ success: true, message: "Staff deleted successfully" });
    } catch (error) {
      console.error("Error deleting staff:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Assignment Routes
  app.post("/api/complaints/:complaintId/assign", requireAdmin, async (req, res) => {
    try {
      const { complaintId } = req.params;
      const { staffId, message } = req.body;
      
      if (!staffId) {
        return res.status(400).json({
          success: false,
          message: "Staff ID is required",
        });
      }
      
      const assignment = await storage.assignComplaintToStaff({
        complaintId,
        staffId,
        assignedBy: req.user.id,
        message: message || null,
      });
      
      // Update complaint status to "Assigned"
      await storage.updateComplaintStatus(complaintId, "Assigned", req.user.id);
      
      res.json({ success: true, assignment });
    } catch (error) {
      console.error("Error assigning complaint:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Export Routes
  app.get("/api/export/daily", requireAdmin, async (req, res) => {
    try {
      const { date } = req.query;
      const targetDate = date ? new Date(date as string) : new Date();
      
      const complaints = await storage.getAllComplaints({ 
        date: targetDate.toISOString().split('T')[0] 
      });
      
      res.json({ 
        success: true, 
        data: {
          date: targetDate.toISOString().split('T')[0],
          complaints,
          summary: {
            total: complaints.length,
            reported: complaints.filter(c => c.status === "Reported").length,
            verified: complaints.filter(c => c.status === "Verified").length,
            assigned: complaints.filter(c => c.status === "Assigned").length,
            resolved: complaints.filter(c => c.status === "Resolved").length,
          }
        }
      });
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // WhatsApp webhook endpoint
  app.post("/api/whatsapp/webhook", async (req, res) => {
    try {
      const { phoneNumber, message, type } = req.body;
      
      if (!phoneNumber || !message) {
        return res.status(400).json({
          success: false,
          message: "Phone number and message are required",
        });
      }
      
      const request = await storage.createWhatsAppRequest({
        phoneNumber,
        message,
        requestType: type || "general",
        status: "pending",
      });
      
      // Process the request based on type
      let response = "आपका संदेश प्राप्त हुआ है। हम जल्द ही आपसे संपर्क करेंगे।";
      
      if (message.toLowerCase().includes("शिकायत") || message.toLowerCase().includes("complaint")) {
        response = "शिकायत दर्ज करने के लिए कृपया इस लिंक पर जाएं: https://setu.jharkhand.gov.in/report";
      } else if (message.toLowerCase().includes("स्थिति") || message.toLowerCase().includes("status")) {
        response = "अपनी शिकायत की स्थिति जांचने के लिए कृपया इस लिंक पर जाएं: https://setu.jharkhand.gov.in/track";
      }
      
      await storage.updateWhatsAppRequestStatus(request.id, "processed");
      
      res.json({ 
        success: true, 
        response,
        requestId: request.id 
      });
    } catch (error) {
      console.error("Error processing WhatsApp request:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // OTP verification endpoints
  app.post("/api/otp/send", async (req, res) => {
    try {
      const { phoneNumber } = req.body;
      
      if (!phoneNumber) {
        return res.status(400).json({
          success: false,
          message: "Phone number is required",
        });
      }

      // Clean up expired OTPs first
      await storage.deleteExpiredOtps();

      // Check if there's already an active OTP for this phone number
      const existingOtp = await storage.getOtpVerification(phoneNumber);
      if (existingOtp && existingOtp.verified === 0 && new Date() < new Date(existingOtp.expiresAt)) {
        // Check rate limiting - allow max 3 attempts per hour
        if ((existingOtp.attempts || 0) >= 3) {
          return res.status(429).json({
            success: false,
            message: "Too many OTP requests. Please try again later.",
          });
        }
      }

      // Generate 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Set expiration to 5 minutes from now
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 5);

      // Store OTP in database
      await storage.createOtpVerification({
        phoneNumber,
        otp: otpCode,
        expiresAt,
        verified: 0,
        attempts: 0,
      });

      // In a real app, send SMS here using Twilio or similar service
      // For now, we'll just log it for development purposes
      console.log(`OTP for ${phoneNumber}: ${otpCode}`);
      
      res.json({ 
        success: true, 
        message: "OTP sent successfully",
        // In development, return the OTP for testing purposes
        ...(process.env.NODE_ENV === 'development' && { otp: otpCode })
      });
      
    } catch (error) {
      console.error("Send OTP error:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to send OTP" 
      });
    }
  });

  app.post("/api/otp/verify", async (req, res) => {
    try {
      const { phoneNumber, otp } = req.body;
      
      if (!phoneNumber || !otp) {
        return res.status(400).json({
          success: false,
          message: "Phone number and OTP are required",
        });
      }

      // Get OTP verification record
      const otpVerification = await storage.getOtpVerification(phoneNumber);
      
      if (!otpVerification) {
        return res.status(400).json({
          success: false,
          message: "No OTP found for this phone number",
        });
      }

      // Check if OTP is expired
      if (new Date() > new Date(otpVerification.expiresAt)) {
        return res.status(400).json({
          success: false,
          message: "OTP has expired. Please request a new one.",
        });
      }

      // Check if too many attempts
      if ((otpVerification.attempts || 0) >= 5) {
        return res.status(429).json({
          success: false,
          message: "Too many verification attempts. Please request a new OTP.",
        });
      }

      // Verify OTP
      const isValid = await storage.verifyOtp(phoneNumber, otp);
      
      if (!isValid) {
        // Increment attempt counter
        await storage.incrementOtpAttempts(phoneNumber);
        
        return res.status(400).json({
          success: false,
          message: "Invalid OTP. Please try again.",
        });
      }

      res.json({ 
        success: true, 
        message: "Phone number verified successfully" 
      });
      
    } catch (error) {
      console.error("Verify OTP error:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to verify OTP" 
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
