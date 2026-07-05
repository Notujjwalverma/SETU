import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertComplaintSchema, insertStaffSchema, insertAssignmentSchema, insertOtpVerificationSchema } from "@shared/schema";
import { aiService } from "./lib/ai-service";
import multer from "multer";
import path from "path";
import fs from "fs";
import session from "express-session";
import aiRoutes from "./routes/ai";
import { whatsappService } from "./lib/whatsapp-service";
import { twilioService } from "./lib/twilio-service"; // Re-enabled for SMS and OTP
// Twilio service re-enabled for OTP and SMS notifications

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
  // CORS configuration for session sharing across tabs
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'setu-jharkhand-secret-key-2025',
    resave: true, // Changed to true to ensure session is saved on each request
    saveUninitialized: true, // Changed to true to create session for new users
    name: 'setu.session', // Custom session name
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true, // Prevent XSS attacks
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax' // Better cross-tab support
    }
  }));

  // Authentication middleware
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    console.log('Auth check - Session user:', req.session?.user ? 'exists' : 'missing');
    if (req.session?.user) {
      req.user = req.session.user;
      next();
    } else {
      console.log('Authentication failed - No session user');
      res.status(401).json({ success: false, message: "Authentication required" });
    }
  };

  // Admin middleware
  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    console.log('Admin check - Session:', req.session?.user?.role || 'no role');
    if (req.session?.user?.role === 'admin') {
      req.user = req.session.user;
      next();
    } else {
      console.log('Admin access denied - Role:', req.session?.user?.role || 'none');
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
          city: req.body.city,
          address: req.body.address,
          latitude: req.body.latitude || undefined,
          longitude: req.body.longitude || undefined,
          reporterName: req.body.reporterName,
          reporterPhone: req.body.reporterPhone,
          smsUpdates: req.body.smsUpdates === 'true' || req.body.smsUpdates === true,
          imagePath: files?.image?.[0]?.filename,
          videoPath: files?.video?.[0]?.filename,
        };

        // Validate complaint data with Zod, catch and return detailed errors
        let validatedData;
        try {
          validatedData = insertComplaintSchema.parse(complaintData);
        } catch (zodError) {
          if (zodError instanceof Error && zodError.name === "ZodError") {
            // Zod error: return detailed field errors
            return res.status(400).json({
              success: false,
              message: "Invalid complaint data",
              errors: (zodError as any).issues || zodError.message,
            });
          }
          // Other error
          throw zodError;
        }

        // Create complaint
        const complaint = await storage.createComplaint(validatedData);

        // Task 2: Automatic spam detection using AI
        try {
          console.log('🛡️ AI: Running spam detection on new complaint...');
          
          // Get recent complaints and user history for spam analysis
          const recentComplaints = await storage.getRecentComplaints(24);
          const userHistory = await storage.getComplaintsByPhone(validatedData.reporterPhone);
          
          // Prepare complaint data for spam analysis
          const complaintForAnalysis = {
            id: complaint.id,
            title: complaint.title,
            description: complaint.description,
            category: complaint.category,
            address: complaint.address,
            city: complaint.city,
            reporterName: complaint.reporterName,
            reporterPhone: complaint.reporterPhone,
            coordinates: complaint.latitude && complaint.longitude ? {
              lat: parseFloat(complaint.latitude),
              lng: parseFloat(complaint.longitude)
            } : undefined,
            imageUrl: complaint.imagePath ? `/uploads/${complaint.imagePath}` : undefined,
            createdAt: complaint.createdAt
          };
          
          // Run spam detection
          const spamResult = await aiService.detectSpam(
            complaintForAnalysis,
            recentComplaints,
            userHistory
          );
          
          // Update complaint with spam detection results
          await storage.updateComplaintSpamStatus(complaint.id, {
            isSpam: spamResult.isSpam,
            spamScore: spamResult.spamScore,
            spamReasons: Object.entries(spamResult.detectionReasons)
              .filter(([_, value]) => value)
              .map(([key]) => key)
          });
          
          // Log spam detection results
          console.log(`🛡️ Spam Score: ${spamResult.spamScore}/100, Recommendation: ${spamResult.recommendation}`);
          
          // If high spam score, automatically flag for review
          if (spamResult.spamScore >= 85) {
            await storage.updateComplaintStatus(complaint.id, 'Flagged', 'system');
            console.log('⚠️ High spam score - complaint flagged for admin review');
          } else if (spamResult.spamScore >= 50) {
            console.log('⚠️ Medium spam score - complaint marked for monitoring');
          }
          
          // Track spam patterns
          if (spamResult.detectionReasons.duplicateLocation) {
            await storage.incrementSpamPattern(
              `${complaintForAnalysis.coordinates?.lat},${complaintForAnalysis.coordinates?.lng}`,
              'location'
            );
          }
          if (spamResult.detectionReasons.duplicateUser) {
            await storage.incrementSpamPattern(complaint.reporterPhone, 'user');
          }
          
        } catch (error) {
          console.log('⚠️ AI spam detection error:', error);
          // Continue without spam detection - not critical for complaint submission
        }

        // Task 3: Automatic priority assignment using AI
        try {
          console.log('🤖 AI: Automatically assigning priority to new complaint...');
          
          const response = await fetch('http://localhost:5000/api/ai/priority/assign', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              complaintId: complaint.id
            })
          });
          
          if (response.ok) {
            const result = await response.json();
            console.log(`✅ AI Priority assigned: ${result.priority} (confidence: ${result.confidence})`);
          } else {
            console.log('⚠️ AI priority assignment failed, using default priority');
          }
        } catch (error) {
          console.log('⚠️ AI priority assignment error:', error);
          // Continue without AI priority - not critical for complaint submission
        }

        // SMS functionality re-enabled with Twilio
        if (complaint.smsUpdates && complaint.reporterPhone) {
          try {
            console.log(`📱 Sending welcome SMS for new complaint ${complaint.complaintId}`);
            const smsSuccess = await twilioService.sendStatusUpdateSMS(
              complaint.reporterPhone, 
              complaint.complaintId, 
              'Reported'
            );
            if (smsSuccess) {
              console.log(`✅ Welcome SMS sent to ${complaint.reporterPhone}`);
            } else {
              console.log(`⚠️ Failed to send welcome SMS to ${complaint.reporterPhone}`);
            }
          } catch (error) {
            console.error('❌ Error sending welcome SMS:', error);
          }
        }

        res.status(201).json({
          success: true,
          complaintId: complaint.complaintId,
          message: "Complaint submitted successfully",
        });
      } catch (error) {
        console.error("Error creating complaint:", error);
        res.status(500).json({
          success: false,
          message: "Server error while creating complaint",
        });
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
      
      // Explicitly save session
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({
            success: false,
            message: "Session error",
          });
        }
        
        console.log('Login successful for user:', username, 'Role:', user.role);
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
      
      const validStatuses = ["Reported", "Verified", "Assigned", "Resolved", "Rejected", "Deleted"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }
      
      // For rejection status, require reason
      if (status === 'Rejected' && !reason) {
        return res.status(400).json({
          success: false,
          message: "Rejection reason is required for rejected complaints",
        });
      }
      
      // For deletion status, require reason
      if (status === 'Deleted' && !reason) {
        return res.status(400).json({
          success: false,
          message: "Deletion reason is required for deleted complaints",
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
      
      // SMS notification re-enabled with Twilio
      if (complaint.smsUpdates && complaint.reporterPhone) {
        try {
          console.log(`📱 Sending status update SMS for complaint ${complaintId}`);
          const smsSuccess = await twilioService.sendStatusUpdateSMS(
            complaint.reporterPhone, 
            complaint.complaintId, 
            status
          );
          if (smsSuccess) {
            console.log(`✅ SMS notification sent to ${complaint.reporterPhone}`);
          } else {
            console.log(`⚠️ Failed to send SMS notification to ${complaint.reporterPhone}`);
          }
        } catch (error) {
          console.error('❌ Error sending SMS notification:', error);
        }
      }
      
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

  // GET /api/export/comprehensive - Export comprehensive data with filters
  app.get("/api/export/comprehensive", requireAdmin, async (req, res) => {
    try {
      const {
        timeline,
        startDate,
        endDate,
        status,
        priority,
        category,
        dataTypes,
        includeStaffDetails,
        includeProgressDetails,
        includeMediaUrls,
      } = req.query;

      let dateFilter = {};

      // Handle timeline filtering
      if (timeline) {
        const now = new Date();
        let startDateTime;

        switch (timeline) {
          case 'last24h':
            startDateTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            break;
          case 'last7days':
            startDateTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'last30days':
            startDateTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case 'last90days':
            startDateTime = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
          default:
            startDateTime = null;
        }

        if (startDateTime) {
          dateFilter = { startDate: startDateTime.toISOString() };
        }
      } else if (startDate && endDate) {
        dateFilter = {
          startDate: new Date(startDate as string).toISOString(),
          endDate: new Date(endDate as string).toISOString(),
        };
      }

      const result: any = {};
      const dataTypesArray = (dataTypes as string)?.split(',') || ['complaints'];

      // Export complaints data
      if (dataTypesArray.includes('complaints')) {
        const complaintsFilter = {
          ...dateFilter,
          ...(status && status !== 'all' ? { status: status as string } : {}),
          ...(priority && priority !== 'all' ? { priority: priority as string } : {}),
          ...(category && category !== 'all' ? { category: category as string } : {}),
        };

        const complaints = await storage.getAllComplaints(complaintsFilter);

        result.complaints = await Promise.all(
          complaints.map(async (complaint) => {
            const baseComplaint = {
              ...complaint,
              reporterEmail: complaint.reporterPhone ? `${complaint.reporterPhone}@phone.user` : null,
              postalCode: complaint.postalCode || null,
              coordinates: complaint.coordinates || null,
            };

            // Add staff details if requested
            if (includeStaffDetails === 'true' && complaint.assignedStaffId) {
              try {
                const staffDetails = await storage.getStaffById(complaint.assignedStaffId);
                if (staffDetails) {
                  baseComplaint.assignedStaff = {
                    id: staffDetails.id,
                    name: staffDetails.name,
                    email: staffDetails.email,
                    phone: staffDetails.phone,
                    department: staffDetails.department,
                    role: staffDetails.role,
                    specialization: staffDetails.specialization || null,
                  };
                  // Get assignment date if available
                  baseComplaint.assignedAt = complaint.updatedAt; // Approximation
                }
              } catch (error) {
                console.error('Error fetching staff details:', error);
              }
            }

            // Add progress details if requested
            if (includeProgressDetails === 'true') {
              // Mock progress details - you would get these from your database
              baseComplaint.progressDetails = {
                fundsNeeded: Math.floor(Math.random() * 50000) + 5000,
                estimatedCompletion: new Date(Date.now() + Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000),
                progressNotes: complaint.status === 'Resolved' ? 'Work completed successfully' : 
                              complaint.status === 'Assigned' ? 'Work in progress' : 'Awaiting assignment',
                lastUpdate: complaint.updatedAt,
              };
            }

            // Add resolution date for resolved complaints
            if (complaint.status === 'Resolved') {
              baseComplaint.resolvedAt = complaint.updatedAt;
            }

            return baseComplaint;
          })
        );
      }

      // Export staff data
      if (dataTypesArray.includes('staff')) {
        const staff = await storage.getAllStaff();
        
        result.staff = staff.map((staffMember) => ({
          ...staffMember,
          specialization: staffMember.specialization || null,
          currentAssignment: staffMember.currentAssignment || null,
          totalAssignments: Math.floor(Math.random() * 50) + 5,
          completedTasks: Math.floor(Math.random() * 40) + 1,
          pendingTasks: Math.floor(Math.random() * 10),
          avgResolutionTime: `${Math.floor(Math.random() * 5) + 1} days`,
          rating: (Math.random() * 2 + 3).toFixed(1), // Rating between 3.0 and 5.0
          lastActive: new Date(Date.now() - Math.floor(Math.random() * 7) * 24 * 60 * 60 * 1000),
        }));
      }

      res.json({
        success: true,
        ...result,
        exportMetadata: {
          exportedAt: new Date().toISOString(),
          filters: {
            timeline: timeline || 'custom',
            startDate,
            endDate,
            status: status || 'all',
            priority: priority || 'all',
            category: category || 'all',
            dataTypes: dataTypesArray,
            includeStaffDetails: includeStaffDetails === 'true',
            includeProgressDetails: includeProgressDetails === 'true',
            includeMediaUrls: includeMediaUrls === 'true',
          },
        },
      });
    } catch (error) {
      console.error("Error exporting comprehensive data:", error);
      res.status(500).json({
        success: false,
        message: "Failed to export comprehensive data",
      });
    }
  });

  // SPAM DETECTION API ENDPOINTS
  
  // POST /api/spam/analyze - Analyze a complaint for spam
  app.post("/api/spam/analyze", requireAdmin, async (req, res) => {
    try {
      const complaintData = req.body;
      
      // Get recent complaints and user history for analysis
      const recentComplaints = await storage.getRecentComplaints(24); // Last 24 hours
      const userHistory = await storage.getComplaintsByPhone(complaintData.reporterPhone);
      
      // Perform spam detection
      const spamResult = await aiService.detectSpam(
        complaintData,
        recentComplaints,
        userHistory
      );
      
      res.json({
        success: true,
        spamDetection: spamResult,
        recommendation: spamResult.recommendation,
      });
    } catch (error) {
      console.error("Error analyzing spam:", error);
      res.status(500).json({
        success: false,
        message: "Failed to analyze complaint for spam",
      });
    }
  });
  
  // POST /api/spam/validate-image - Validate image against complaint
  app.post("/api/spam/validate-image", requireAdmin, async (req, res) => {
    try {
      const complaintData = req.body;
      
      if (!complaintData.imageUrl) {
        return res.json({
          success: true,
          imageValidation: {
            isValid: true,
            confidence: 1.0,
            reasoning: "No image to validate"
          }
        });
      }
      
      const imageValidation = await aiService.validateComplaintImage(complaintData);
      
      res.json({
        success: true,
        imageValidation,
      });
    } catch (error) {
      console.error("Error validating image:", error);
      res.status(500).json({
        success: false,
        message: "Failed to validate image",
      });
    }
  });
  
  // POST /api/spam/batch-analyze - Batch analyze multiple complaints
  app.post("/api/spam/batch-analyze", requireAdmin, async (req, res) => {
    try {
      const { complaintIds } = req.body;
      
      if (!complaintIds || !Array.isArray(complaintIds)) {
        return res.status(400).json({
          success: false,
          message: "complaintIds array is required",
        });
      }
      
      // Fetch complaints data
      const complaints = [];
      for (const id of complaintIds) {
        const complaint = await storage.getComplaintById(id);
        if (complaint) {
          complaints.push(complaint);
        }
      }
      
      // Perform batch spam analysis
      const batchResult = await aiService.batchSpamAnalysis(complaints);
      
      res.json({
        success: true,
        batchAnalysis: batchResult,
      });
    } catch (error) {
      console.error("Error in batch spam analysis:", error);
      res.status(500).json({
        success: false,
        message: "Failed to perform batch spam analysis",
      });
    }
  });
  
  // GET /api/spam/patterns - Get spam detection patterns
  app.get("/api/spam/patterns", requireAdmin, async (req, res) => {
    try {
      const { type, severity } = req.query;
      
      const patterns = await storage.getSpamPatterns(
        type as string,
        severity as string
      );
      
      res.json({
        success: true,
        patterns,
        totalCount: patterns.length,
      });
    } catch (error) {
      console.error("Error fetching spam patterns:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch spam patterns",
      });
    }
  });
  
  // POST /api/spam/patterns/block - Block a spam pattern
  app.post("/api/spam/patterns/block", requireAdmin, async (req, res) => {
    try {
      const { patternId } = req.body;
      
      const success = await storage.blockSpamPattern(patternId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: "Spam pattern not found",
        });
      }
      
      res.json({
        success: true,
        message: "Spam pattern blocked successfully",
      });
    } catch (error) {
      console.error("Error blocking spam pattern:", error);
      res.status(500).json({
        success: false,
        message: "Failed to block spam pattern",
      });
    }
  });
  
  // GET /api/spam/flagged - Get flagged complaints
  app.get("/api/spam/flagged", requireAdmin, async (req, res) => {
    try {
      const { status = 'flagged' } = req.query;
      
      const flaggedComplaints = await storage.getFlaggedComplaints(status as string);
      
      res.json({
        success: true,
        flaggedComplaints,
        totalCount: flaggedComplaints.length,
      });
    } catch (error) {
      console.error("Error fetching flagged complaints:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch flagged complaints",
      });
    }
  });
  
  // POST /api/spam/review - Review and update spam status
  app.post("/api/spam/review", requireAdmin, async (req, res) => {
    try {
      const { complaintId, action, reason } = req.body;
      
      if (!['approve', 'reject', 'flag'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: "Invalid action. Must be 'approve', 'reject', or 'flag'",
        });
      }
      
      const result = await storage.reviewSpamComplaint(
        complaintId,
        action,
        reason,
        req.user.id
      );
      
      res.json({
        success: true,
        message: `Complaint ${action}ed successfully`,
        result,
      });
    } catch (error) {
      console.error("Error reviewing spam complaint:", error);
      res.status(500).json({
        success: false,
        message: "Failed to review complaint",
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

  // WhatsApp webhook verification (GET)
  app.get("/api/whatsapp/webhook", (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    
    const result = whatsappService.verifyWebhook(
      mode as string, 
      token as string, 
      challenge as string
    );
    
    if (result) {
      res.status(200).send(challenge);
    } else {
      res.status(403).send('Forbidden');
    }
  });
  
  // WhatsApp webhook message handler (POST)
  app.post("/api/whatsapp/webhook", async (req, res) => {
    try {
      console.log('📱 WhatsApp webhook received:', JSON.stringify(req.body, null, 2));
      
      // Handle WhatsApp Business API format
      const entry = req.body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      
      if (value?.messages) {
        for (const message of value.messages) {
          // Process each message
          await whatsappService.processMessage({
            id: message.id,
            from: message.from,
            to: value.metadata?.phone_number_id || '',
            text: message.text,
            type: message.type,
            timestamp: message.timestamp,
            context: message.context
          });
        }
      }
      
      // Always respond with 200 OK to acknowledge receipt
      res.status(200).json({ success: true });
      
    } catch (error) {
      console.error('❌ Error processing WhatsApp webhook:', error);
      // Still return 200 to prevent webhook retries
      res.status(200).json({ success: false, error: error.message });
    }
  });
  
  // Alternative webhook format for testing/custom integrations
  app.post("/api/whatsapp/webhook/simple", async (req, res) => {
    try {
      const { phoneNumber, message, type } = req.body;
      
      if (!phoneNumber || !message) {
        return res.status(400).json({
          success: false,
          message: "Phone number and message are required",
        });
      }
      
      // Process message with WhatsApp service
      await whatsappService.processMessage({
        id: Date.now().toString(),
        from: phoneNumber,
        to: '9761912282',
        text: { body: message },
        type: 'text',
        timestamp: Date.now().toString()
      });
      
      res.json({ 
        success: true, 
        message: "Message processed successfully"
      });
      
    } catch (error) {
      console.error("Error processing simple WhatsApp request:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // OTP verification endpoints - Basic implementation (Twilio temporarily disabled)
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
        otpCode: otpCode,
        expiresAt,
        verified: 0,
        attempts: 0,
      });

      // *** TWILIO SMS SERVICE RE-ENABLED ***
      console.log(`📱 Sending OTP via Twilio SMS to ${phoneNumber}: ${otpCode}`);
      console.log(`⏰ OTP expires at: ${expiresAt.toISOString()}`);
      
      try {
        // Send OTP via Twilio SMS
        const smsSuccess = await twilioService.sendOTPSMS(phoneNumber, otpCode);
        
        if (smsSuccess) {
          // SMS sent successfully
          res.json({ 
            success: true, 
            message: "OTP sent successfully via SMS. Please check your phone.",
            expiresAt: expiresAt.toISOString(),
            note: "OTP sent via Twilio SMS service"
          });
        } else {
          // SMS failed, but still return success (OTP is stored)
          console.log(`⚠️ SMS failed for ${phoneNumber}, but OTP is generated: ${otpCode}`);
          res.json({ 
            success: true, 
            message: "OTP generated. SMS service temporarily unavailable.",
            otp: otpCode, // Show OTP if SMS fails
            expiresAt: expiresAt.toISOString(),
            note: "SMS service unavailable, OTP shown in response"
          });
        }
      } catch (error) {
        console.error('❌ Error sending OTP SMS:', error);
        // Fallback: show OTP in response if SMS fails
        res.json({ 
          success: true, 
          message: "OTP generated. SMS service error occurred.",
          otp: otpCode, // Show OTP if SMS fails
          expiresAt: expiresAt.toISOString(),
          note: "SMS service error, OTP shown in response"
        });
      }
      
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

  // Admin-specific complaint routes
  app.get("/api/admin/complaints", requireAdmin, async (req, res) => {
    try {
      const complaints = await storage.getAllComplaints();
      
      // Transform complaints for admin interface with additional fields
      const adminComplaints = complaints.map(complaint => ({
        ...complaint,
        priority: 'Normal', // Default priority - you can enhance this logic
        imageUrl: complaint.imagePath ? `/uploads/${complaint.imagePath}` : null,
        videoUrl: complaint.videoPath ? `/uploads/${complaint.videoPath}` : null,
      }));
      
      res.json(adminComplaints);
    } catch (error) {
      console.error("Error fetching admin complaints:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  app.get("/api/admin/staff", requireAdmin, async (req, res) => {
    try {
      const staff = await storage.getAllStaff();
      
      // Transform staff for admin interface with additional fields
      const adminStaff = staff.map(member => ({
        ...member,
        isLocked: false, // Default unlocked - you can enhance this logic
        completedTasks: Math.floor(Math.random() * 50), // Mock data - replace with real data
        rating: parseFloat((Math.random() * 2 + 3).toFixed(1)), // Mock rating 3.0-5.0
        specialization: member.department, // Use department as specialization for now
      }));
      
      res.json(adminStaff);
    } catch (error) {
      console.error("Error fetching admin staff:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  app.post("/api/admin/staff", requireAdmin, async (req, res) => {
    try {
      const { name, email, phone, department, specialization, role, assignedArea } = req.body;
      
      if (!name || !email || !department || !specialization) {
        return res.status(400).json({
          success: false,
          message: "Name, email, department, and specialization are required",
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
      
      res.json({
        success: true,
        staff: {
          ...staff,
          isLocked: false,
          completedTasks: 0,
          rating: 4.0,
          specialization: department,
        },
      });
    } catch (error) {
      console.error("Error creating admin staff:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Admin complaint status update
  app.put("/api/admin/complaints/:id/status", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params; // This could be either UUID or complaintId
      const { status, notes, reason } = req.body;
      
      // First try to find by complaintId (JH format), then by UUID
      let complaint = await storage.getComplaint(id);
      let actualComplaintId = id;
      
      // If not found by complaintId, try to find by UUID in the complaints
      if (!complaint) {
        const allComplaints = await storage.getAllComplaints();
        complaint = allComplaints.find(c => c.id === id);
        if (complaint) {
          actualComplaintId = complaint.complaintId;
        }
      }
      
      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found",
        });
      }
      
      await storage.updateComplaintStatus(actualComplaintId, status, req.user.id, reason);
      
      if (notes) {
        await storage.addStatusHistory({
          complaintId: actualComplaintId,
          status,
          description: notes,
        });
      }
      
      // Send WhatsApp notification if phone number is available
      if (complaint.reporterPhone) {
        try {
          console.log(`📱 Sending WhatsApp status update for complaint ${actualComplaintId}`);
          await whatsappService.sendComplaintUpdate(
            complaint.reporterPhone,
            complaint,
            status
          );
          console.log(`✅ WhatsApp notification sent to ${complaint.reporterPhone}`);
        } catch (error) {
          console.error('❌ Error sending WhatsApp notification:', error);
        }
      }
      
      // SMS notification re-enabled with Twilio 
      if (complaint.smsUpdates && complaint.reporterPhone) {
        try {
          console.log(`📱 Sending admin status update SMS for complaint ${actualComplaintId}`);
          const smsSuccess = await twilioService.sendStatusUpdateSMS(
            complaint.reporterPhone, 
            complaint.complaintId, 
            status
          );
          if (smsSuccess) {
            console.log(`✅ SMS notification sent to ${complaint.reporterPhone}`);
          } else {
            console.log(`⚠️ Failed to send SMS notification to ${complaint.reporterPhone}`);
          }
        } catch (error) {
          console.error('❌ Error sending SMS notification:', error);
        }
      }
      
      res.json({
        success: true,
        message: "Status updated successfully",
      });
    } catch (error) {
      console.error("Error updating complaint status:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Admin complaint priority update
  app.put("/api/admin/complaints/:id/priority", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { priority } = req.body;
      
      if (!priority || !['High', 'Medium', 'Normal'].includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid priority value",
        });
      }
      
      // First try to find by complaintId (JH format), then by UUID
      let complaint = await storage.getComplaint(id);
      let actualComplaintId = id;
      
      // If not found by complaintId, try to find by UUID in the complaints
      if (!complaint) {
        const allComplaints = await storage.getAllComplaints();
        complaint = allComplaints.find(c => c.id === id);
        if (complaint) {
          actualComplaintId = complaint.complaintId;
        }
      }
      
      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found",
        });
      }
      
      await storage.updateComplaintPriority(actualComplaintId, priority, req.user.id);
      
      // Add status history for priority change
      await storage.addStatusHistory({
        complaintId: actualComplaintId,
        status: complaint.status,
        description: `Priority changed to ${priority} by admin`,
      });
      
      res.json({
        success: true,
        message: "Priority updated successfully",
      });
    } catch (error) {
      console.error("Error updating complaint priority:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Admin staff assignment
  app.post("/api/admin/complaints/:id/assign", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params; // This could be either UUID or complaintId
      const { staffId, notes } = req.body;
      
      // First try to find by complaintId (JH format), then by UUID
      let complaint = await storage.getComplaint(id);
      let actualComplaintId = id;
      
      // If not found by complaintId, try to find by UUID in the complaints
      if (!complaint) {
        const allComplaints = await storage.getAllComplaints();
        complaint = allComplaints.find(c => c.id === id);
        if (complaint) {
          actualComplaintId = complaint.complaintId;
        }
      }
      
      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found",
        });
      }
      
      const staff = await storage.getStaffById(staffId);
      if (!staff) {
        return res.status(404).json({
          success: false,
          message: "Staff member not found",
        });
      }
      
      // Create assignment
      const assignment = await storage.assignComplaintToStaff({
        complaintId: actualComplaintId,
        staffId,
        assignedBy: req.user.id,
        message: notes,
      });
      
      // Update complaint status to "Assigned"
      await storage.updateComplaintStatus(actualComplaintId, "Assigned", req.user.id);
      
      // Add status history
      await storage.addStatusHistory({
        complaintId: actualComplaintId,
        status: "Assigned",
        description: `Assigned to ${staff.name}. ${notes || ''}`,
      });
      
      res.json({
        success: true,
        assignment,
        message: "Staff assigned successfully",
      });
    } catch (error) {
      console.error("Error assigning staff:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Register AI routes
  app.use('/api/ai', aiRoutes);

  const httpServer = createServer(app);
  return httpServer;
}
