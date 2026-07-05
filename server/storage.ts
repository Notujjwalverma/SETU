import { 
  type User, 
  type InsertUser, 
  type Complaint, 
  type InsertComplaint, 
  type StatusHistory, 
  type InsertStatusHistory,
  type Staff,
  type InsertStaff,
  type Assignment,
  type InsertAssignment,
  type WhatsAppRequest,
  type InsertWhatsAppRequest,
  type OtpVerification,
  type InsertOtpVerification,
  type SpamDetectionPattern,
  type InsertSpamPattern,
  type AdminActivity,
  type InsertAdminActivity
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  authenticateUser(username: string, password: string): Promise<User | null>;
  
  // Complaint management
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  getComplaint(complaintId: string): Promise<Complaint | undefined>;
  getAllComplaints(options?: { category?: string; status?: string; limit?: number; offset?: number; date?: string }): Promise<Complaint[]>;
  updateComplaintStatus(complaintId: string, status: string, userId?: string): Promise<void>;
  updateComplaintPriority(complaintId: string, priority: string, userId?: string): Promise<void>;
  updateComplaintDescription(complaintId: string, description: string, userId?: string): Promise<void>;
  updateComplaintMergeInfo(complaintId: string, mergedComplaintIds: string[], reason: string): Promise<void>;
  markComplaintAsMerged(complaintId: string, mergedIntoId: string, reason: string): Promise<void>;
  
  // Status history
  addStatusHistory(history: InsertStatusHistory): Promise<StatusHistory>;
  getStatusHistory(complaintId: string): Promise<StatusHistory[]>;
  
  // Staff management
  createStaff(staff: InsertStaff): Promise<Staff>;
  getAllStaff(): Promise<Staff[]>;
  getStaffById(id: string): Promise<Staff | undefined>;
  updateStaff(id: string, updates: Partial<InsertStaff>): Promise<Staff | undefined>;
  deleteStaff(id: string): Promise<boolean>;
  
  // Assignment management
  assignComplaintToStaff(assignment: InsertAssignment): Promise<Assignment>;
  getAssignmentsByStaff(staffId: string): Promise<Assignment[]>;
  getAssignmentsByComplaint(complaintId: string): Promise<Assignment[]>;
  
  // WhatsApp integration
  createWhatsAppRequest(request: InsertWhatsAppRequest): Promise<WhatsAppRequest>;
  getWhatsAppRequests(status?: string): Promise<WhatsAppRequest[]>;
  updateWhatsAppRequestStatus(id: string, status: string): Promise<void>;
  
  // OTP verification
  createOtpVerification(otp: InsertOtpVerification): Promise<OtpVerification>;
  getOtpVerification(phoneNumber: string): Promise<OtpVerification | undefined>;
  verifyOtp(phoneNumber: string, otp: string): Promise<boolean>;
  incrementOtpAttempts(phoneNumber: string): Promise<void>;
  deleteExpiredOtps(): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private complaints: Map<string, Complaint>;
  private statusHistory: Map<string, StatusHistory[]>;
  private staff: Map<string, Staff>;
  private assignments: Map<string, Assignment>;
  private whatsappRequests: Map<string, WhatsAppRequest>;
  private otpVerifications: Map<string, OtpVerification>;

  constructor() {
    this.users = new Map();
    this.complaints = new Map();
    this.statusHistory = new Map();
    this.staff = new Map();
    this.assignments = new Map();
    this.whatsappRequests = new Map();
    this.otpVerifications = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      role: insertUser.role || "citizen",
      name: insertUser.name || null,
      department: insertUser.department || null,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async authenticateUser(username: string, password: string): Promise<User | null> {
    const user = await this.getUserByUsername(username);
    if (user && user.password === password) {
      return user;
    }
    return null;
  }

  generateComplaintId(): string {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(Math.random() * 900000) + 100000;
    return `JH${year}${randomNum}`;
  }

  async createComplaint(insertComplaint: InsertComplaint): Promise<Complaint> {
    const id = randomUUID();
    const complaintId = this.generateComplaintId();
    const now = new Date();
    
    // Calculate initial priority based on similar complaints
    const initialPriority = await this.calculateInitialPriority(insertComplaint);
    
    const complaint: Complaint = {
      ...insertComplaint,
      id,
      complaintId,
      status: "Reported",
      priority: initialPriority,
      latitude: insertComplaint.latitude || null,
      longitude: insertComplaint.longitude || null,
      imagePath: insertComplaint.imagePath || null,
      videoPath: insertComplaint.videoPath || null,
      phoneVerified: 1, // Mark as verified since OTP process completed
      smsUpdates: insertComplaint.smsUpdates ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    };
    
    this.complaints.set(complaintId, complaint);
    
    // Add initial status history
    await this.addStatusHistory({
      complaintId,
      status: "Reported",
      description: `Complaint has been successfully submitted and is under review.${initialPriority !== 'Normal' ? ` Priority automatically set to ${initialPriority} due to similar complaints in the area.` : ''}`,
    });
    
    // Check and escalate similar complaints if needed
    await this.escalateSimilarComplaints(complaint);
    
    return complaint;
  }

  async getComplaint(complaintId: string): Promise<Complaint | undefined> {
    return this.complaints.get(complaintId);
  }

  async getAllComplaints(options?: { category?: string; status?: string; limit?: number; offset?: number; date?: string }): Promise<Complaint[]> {
    let complaints = Array.from(this.complaints.values());
    
    if (options?.category) {
      complaints = complaints.filter(c => c.category === options.category);
    }
    
    if (options?.status) {
      complaints = complaints.filter(c => c.status === options.status);
    }
    
    if (options?.date) {
      const targetDate = new Date(options.date);
      complaints = complaints.filter(c => {
        const complaintDate = new Date(c.createdAt!);
        return complaintDate.toDateString() === targetDate.toDateString();
      });
    }
    
    // Sort by creation date (newest first)
    complaints.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    
    if (options?.offset) {
      complaints = complaints.slice(options.offset);
    }
    
    if (options?.limit) {
      complaints = complaints.slice(0, options.limit);
    }
    
    return complaints;
  }

  async updateComplaintStatus(complaintId: string, status: string, userId?: string, reason?: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.status = status;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry with specific handling for rejection and deletion
      let description: string;
      if (status === 'Rejected' && reason) {
        description = `Complaint rejected${userId ? ` by admin` : ''}. Reason: ${reason}`;
      } else if (status === 'Deleted' && reason) {
        description = `Complaint deleted${userId ? ` by admin` : ''}. Reason: ${reason}`;
      } else {
        description = `Status updated to ${status}${userId ? ` by official` : ''}`;
      }
      
      await this.addStatusHistory({
        complaintId,
        status,
        description,
      });
    }
  }

  async updateComplaintPriority(complaintId: string, priority: string, userId?: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      const oldPriority = complaint.priority;
      complaint.priority = priority;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry for priority change
      await this.addStatusHistory({
        complaintId,
        status: complaint.status,
        description: `Priority changed from ${oldPriority} to ${priority}${userId ? ` by admin` : ''}`,
      });
    }
  }

  async updateComplaintDescription(complaintId: string, description: string, userId?: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.description = description;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry for description change
      await this.addStatusHistory({
        complaintId,
        status: complaint.status,
        description: `Complaint description updated${userId ? ` by ${userId}` : ' (merged duplicate complaints)'}`,
      });
    }
  }

  async updateComplaintMergeInfo(complaintId: string, mergedComplaintIds: string[], reason: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.mergedComplaintIds = JSON.stringify(mergedComplaintIds);
      complaint.mergeReason = reason;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry for merge
      await this.addStatusHistory({
        complaintId,
        status: complaint.status,
        description: `${reason}. Merged complaints: ${mergedComplaintIds.join(', ')}`,
      });
    }
  }

  async markComplaintAsMerged(complaintId: string, mergedIntoId: string, reason: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.isMerged = 1;
      complaint.mergedIntoId = mergedIntoId;
      complaint.mergeReason = reason;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry for being merged
      await this.addStatusHistory({
        complaintId,
        status: 'Merged',
        description: reason,
      });
    }
  }

  async addStatusHistory(history: InsertStatusHistory): Promise<StatusHistory> {
    const id = randomUUID();
    const statusEntry: StatusHistory = {
      ...history,
      id,
      description: history.description || null,
      createdAt: new Date(),
    };
    
    if (!this.statusHistory.has(history.complaintId)) {
      this.statusHistory.set(history.complaintId, []);
    }
    
    this.statusHistory.get(history.complaintId)!.push(statusEntry);
    return statusEntry;
  }

  async getStatusHistory(complaintId: string): Promise<StatusHistory[]> {
    return this.statusHistory.get(complaintId) || [];
  }

  // Staff management methods
  async createStaff(insertStaff: InsertStaff): Promise<Staff> {
    const id = randomUUID();
    const now = new Date();
    const staff: Staff = {
      ...insertStaff,
      id,
      role: insertStaff.role || "field_staff",
      phone: insertStaff.phone || null,
      assignedArea: insertStaff.assignedArea || null,
      isActive: insertStaff.isActive ?? 1,
      createdAt: now,
      updatedAt: now,
    };
    this.staff.set(id, staff);
    return staff;
  }

  async getAllStaff(): Promise<Staff[]> {
    return Array.from(this.staff.values()).filter(s => s.isActive === 1);
  }

  async getStaffById(id: string): Promise<Staff | undefined> {
    return this.staff.get(id);
  }

  async updateStaff(id: string, updates: Partial<InsertStaff>): Promise<Staff | undefined> {
    const staff = this.staff.get(id);
    if (staff) {
      const updatedStaff = {
        ...staff,
        ...updates,
        updatedAt: new Date(),
      };
      this.staff.set(id, updatedStaff);
      return updatedStaff;
    }
    return undefined;
  }

  async deleteStaff(id: string): Promise<boolean> {
    const staff = this.staff.get(id);
    if (staff) {
      staff.isActive = 0;
      staff.updatedAt = new Date();
      this.staff.set(id, staff);
      return true;
    }
    return false;
  }

  // Assignment methods
  async assignComplaintToStaff(insertAssignment: InsertAssignment): Promise<Assignment> {
    const id = randomUUID();
    const assignment: Assignment = {
      ...insertAssignment,
      id,
      message: insertAssignment.message || null,
      assignedAt: new Date(),
    };
    this.assignments.set(id, assignment);
    return assignment;
  }

  async getAssignmentsByStaff(staffId: string): Promise<Assignment[]> {
    return Array.from(this.assignments.values()).filter(a => a.staffId === staffId);
  }

  async getAssignmentsByComplaint(complaintId: string): Promise<Assignment[]> {
    return Array.from(this.assignments.values()).filter(a => a.complaintId === complaintId);
  }

  // WhatsApp methods
  async createWhatsAppRequest(insertRequest: InsertWhatsAppRequest): Promise<WhatsAppRequest> {
    const id = randomUUID();
    const request: WhatsAppRequest = {
      ...insertRequest,
      id,
      complaintId: insertRequest.complaintId || null,
      status: insertRequest.status || "pending",
      createdAt: new Date(),
    };
    this.whatsappRequests.set(id, request);
    return request;
  }

  async getWhatsAppRequests(status?: string): Promise<WhatsAppRequest[]> {
    let requests = Array.from(this.whatsappRequests.values());
    if (status) {
      requests = requests.filter(r => r.status === status);
    }
    return requests.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async updateWhatsAppRequestStatus(id: string, status: string): Promise<void> {
    const request = this.whatsappRequests.get(id);
    if (request) {
      request.status = status;
      this.whatsappRequests.set(id, request);
    }
  }

  // OTP verification methods
  async createOtpVerification(insertOtp: InsertOtpVerification): Promise<OtpVerification> {
    const id = randomUUID();
    const otp: OtpVerification = {
      ...insertOtp,
      id,
      verified: insertOtp.verified || 0,
      attempts: insertOtp.attempts || 0,
      createdAt: new Date(),
    };
    this.otpVerifications.set(insertOtp.phoneNumber, otp);
    return otp;
  }

  async getOtpVerification(phoneNumber: string): Promise<OtpVerification | undefined> {
    return this.otpVerifications.get(phoneNumber);
  }

  async verifyOtp(phoneNumber: string, otpCode: string): Promise<boolean> {
    const otpVerification = this.otpVerifications.get(phoneNumber);
    if (!otpVerification) return false;
    
    if (otpVerification.otpCode !== otpCode) {
      otpVerification.attempts++;
      this.otpVerifications.set(phoneNumber, otpVerification);
      return false;
    }
    
    if (otpVerification.expiresAt < new Date()) {
      return false;
    }
    
    otpVerification.verified = 1;
    this.otpVerifications.set(phoneNumber, otpVerification);
    return true;
  }

  // SPAM DETECTION STORAGE METHODS

  // Get recent complaints within specified hours
  async getRecentComplaints(hours: number = 24): Promise<Complaint[]> {
    const timeThreshold = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    return Array.from(this.complaints.values())
      .filter(complaint => new Date(complaint.createdAt) >= timeThreshold)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Get complaints by phone number
  async getComplaintsByPhone(phoneNumber: string): Promise<Complaint[]> {
    return Array.from(this.complaints.values())
      .filter(complaint => complaint.reporterPhone === phoneNumber)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Update complaint spam detection results
  async updateComplaintSpamStatus(
    complaintId: string, 
    spamData: {
      isSpam: boolean;
      spamScore: number;
      spamReasons: string[];
      imageValidation?: any;
    }
  ): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.isSpam = spamData.isSpam ? 1 : 0;
      complaint.spamScore = spamData.spamScore;
      complaint.spamReasons = JSON.stringify(spamData.spamReasons);
      complaint.spamAnalyzedAt = new Date();
      
      if (spamData.imageValidation) {
        complaint.imageValidation = JSON.stringify(spamData.imageValidation);
      }
      
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
    }
  }

  // Get flagged complaints
  async getFlaggedComplaints(status: string = 'flagged'): Promise<Complaint[]> {
    return Array.from(this.complaints.values())
      .filter(complaint => {
        if (status === 'flagged') {
          return complaint.isSpam === 1 || (complaint.spamScore && complaint.spamScore >= 50);
        }
        return complaint.status === status;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Review spam complaint (approve/reject/flag)
  async reviewSpamComplaint(
    complaintId: string,
    action: 'approve' | 'reject' | 'flag',
    reason: string,
    adminId: string
  ): Promise<Complaint | null> {
    const complaint = this.complaints.get(complaintId);
    if (!complaint) return null;

    switch (action) {
      case 'approve':
        complaint.isSpam = 0;
        complaint.status = 'Reported';
        break;
      case 'reject':
        complaint.isSpam = 1;
        complaint.status = 'Rejected';
        break;
      case 'flag':
        // Keep as flagged for further review
        break;
    }
    
    complaint.updatedAt = new Date();
    this.complaints.set(complaintId, complaint);
    
    // Log admin activity
    await this.logAdminActivity({
      adminId,
      activity: 'spam_review',
      entityType: 'complaint',
      entityId: complaintId,
      description: `${action.charAt(0).toUpperCase() + action.slice(1)}ed complaint due to: ${reason}`,
      metadata: JSON.stringify({ action, reason, spamScore: complaint.spamScore })
    });
    
    return complaint;
  }

  // Spam pattern management methods
  private spamPatterns = new Map<string, SpamDetectionPattern>();

  async createSpamPattern(pattern: InsertSpamPattern): Promise<SpamDetectionPattern> {
    const id = randomUUID();
    const now = new Date();
    const spamPattern: SpamDetectionPattern = {
      ...pattern,
      id,
      detectionCount: 1,
      firstDetectedAt: now,
      lastDetectedAt: now,
      isBlocked: pattern.isBlocked || 0,
      createdAt: now,
      updatedAt: now,
    };
    
    this.spamPatterns.set(id, spamPattern);
    return spamPattern;
  }

  async getSpamPatterns(type?: string, severity?: string): Promise<SpamDetectionPattern[]> {
    let patterns = Array.from(this.spamPatterns.values());
    
    if (type) {
      patterns = patterns.filter(p => p.patternType === type);
    }
    
    if (severity) {
      patterns = patterns.filter(p => p.severity === severity);
    }
    
    return patterns.sort((a, b) => new Date(b.lastDetectedAt).getTime() - new Date(a.lastDetectedAt).getTime());
  }

  async updateSpamPattern(id: string, updates: Partial<SpamDetectionPattern>): Promise<SpamDetectionPattern | null> {
    const pattern = this.spamPatterns.get(id);
    if (!pattern) return null;
    
    const updatedPattern = {
      ...pattern,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.spamPatterns.set(id, updatedPattern);
    return updatedPattern;
  }

  async blockSpamPattern(id: string): Promise<boolean> {
    const pattern = this.spamPatterns.get(id);
    if (!pattern) return false;
    
    pattern.isBlocked = 1;
    pattern.updatedAt = new Date();
    this.spamPatterns.set(id, pattern);
    return true;
  }

  async incrementSpamPattern(identifier: string, patternType: string): Promise<void> {
    // Find existing pattern or create new one
    const existingPattern = Array.from(this.spamPatterns.values())
      .find(p => p.identifier === identifier && p.patternType === patternType);
    
    if (existingPattern) {
      existingPattern.detectionCount++;
      existingPattern.lastDetectedAt = new Date();
      existingPattern.updatedAt = new Date();
      this.spamPatterns.set(existingPattern.id, existingPattern);
    } else {
      await this.createSpamPattern({
        patternType: patternType as any,
        identifier,
        severity: 'low',
        metadata: JSON.stringify({ firstDetection: new Date() })
      });
    }
  }

  // Check if pattern is blocked
  async isPatternBlocked(identifier: string, patternType: string): Promise<boolean> {
    const pattern = Array.from(this.spamPatterns.values())
      .find(p => p.identifier === identifier && p.patternType === patternType);
    
    return pattern ? pattern.isBlocked === 1 : false;
  }

  // Log admin activity (helper method)
  private async logAdminActivity(activity: InsertAdminActivity): Promise<void> {
    const id = randomUUID();
    const adminActivity: AdminActivity = {
      ...activity,
      id,
      createdAt: new Date(),
    };
    
    // In a real implementation, you'd save this to the database
    // For now, we'll just log it
    console.log('Admin Activity:', adminActivity);
  }

  async incrementOtpAttempts(phoneNumber: string): Promise<void> {
    const otpVerification = this.otpVerifications.get(phoneNumber);
    if (otpVerification) {
      otpVerification.attempts = (otpVerification.attempts || 0) + 1;
      this.otpVerifications.set(phoneNumber, otpVerification);
    }
  }

  async deleteExpiredOtps(): Promise<void> {
    const now = new Date();
    const phoneNumbers = Array.from(this.otpVerifications.keys());
    for (const phoneNumber of phoneNumbers) {
      const otp = this.otpVerifications.get(phoneNumber);
      if (otp && now > new Date(otp.expiresAt)) {
        this.otpVerifications.delete(phoneNumber);
      }
    }
  }

  // Helper method to calculate initial priority based on similar complaints
  private async calculateInitialPriority(newComplaint: InsertComplaint): Promise<string> {
    const allComplaints = Array.from(this.complaints.values());
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    // Find similar complaints in the same area and category within the last 7 days
    const similarComplaints = allComplaints.filter(complaint => {
      const complaintDate = new Date(complaint.createdAt!);
      const isSameCategory = complaint.category === newComplaint.category;
      const isSameCity = complaint.city === newComplaint.city;
      const isRecent = complaintDate >= sevenDaysAgo;
      const isActiveComplaint = !['Resolved', 'Rejected'].includes(complaint.status);
      
      // Check if addresses are similar (basic string similarity)
      const addressSimilarity = this.calculateAddressSimilarity(complaint.address, newComplaint.address);
      const isSimilarLocation = addressSimilarity > 0.3; // 30% similarity threshold
      
      return isSameCategory && isSameCity && isRecent && isActiveComplaint && isSimilarLocation;
    });
    
    // Determine priority based on number of similar complaints
    if (similarComplaints.length >= 3) {
      return 'High'; // 3 or more similar complaints = High priority
    } else if (similarComplaints.length >= 2) {
      return 'Medium'; // 2 similar complaints = Medium priority
    }
    
    return 'Normal'; // Default priority
  }
  
  // Helper method to escalate priority of similar existing complaints
  private async escalateSimilarComplaints(newComplaint: Complaint): Promise<void> {
    const allComplaints = Array.from(this.complaints.values());
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    // Find similar complaints that can be escalated
    const similarComplaints = allComplaints.filter(complaint => {
      const complaintDate = new Date(complaint.createdAt!);
      const isSameCategory = complaint.category === newComplaint.category;
      const isSameCity = complaint.city === newComplaint.city;
      const isRecent = complaintDate >= sevenDaysAgo;
      const isActiveComplaint = !['Resolved', 'Rejected'].includes(complaint.status);
      const isDifferentComplaint = complaint.id !== newComplaint.id;
      
      // Check if addresses are similar
      const addressSimilarity = this.calculateAddressSimilarity(complaint.address, newComplaint.address);
      const isSimilarLocation = addressSimilarity > 0.3;
      
      return isSameCategory && isSameCity && isRecent && isActiveComplaint && isDifferentComplaint && isSimilarLocation;
    });
    
    // Escalate priority if there are multiple similar complaints
    if (similarComplaints.length >= 2) {
      for (const complaint of similarComplaints) {
        let newPriority = complaint.priority;
        
        if (complaint.priority === 'Normal' && similarComplaints.length >= 2) {
          newPriority = 'Medium';
        } else if (complaint.priority === 'Medium' && similarComplaints.length >= 3) {
          newPriority = 'High';
        }
        
        if (newPriority !== complaint.priority) {
          await this.updateComplaintPriority(complaint.complaintId, newPriority, 'system');
        }
      }
    }
  }
  
  // Helper method to calculate address similarity (simple implementation)
  private calculateAddressSimilarity(address1: string, address2: string): number {
    const normalize = (str: string) => str.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const norm1 = normalize(address1);
    const norm2 = normalize(address2);
    
    // Split into words and find common words
    const words1 = norm1.split(/\s+/);
    const words2 = norm2.split(/\s+/);
    
    const commonWords = words1.filter(word => 
      word.length > 2 && words2.some(w => w.includes(word) || word.includes(w))
    );
    
    // Return similarity ratio
    return commonWords.length / Math.max(words1.length, words2.length);
  }
}

export const storage = new MemStorage();

// Create default admin user and some sample staff
storage.createUser({
  username: "admin",
  password: "admin123", // In production, this should be hashed
  role: "admin",
  name: "Administrator",
  department: "Municipal Corporation",
});

// Create sample staff members
storage.createStaff({
  name: "राज कुमार",
  email: "raj.kumar@jharkhand.gov.in",
  phone: "+91-9876543210",
  department: "Road Maintenance",
  role: "field_staff",
  assignedArea: "Ranchi Zone 1",
});

storage.createStaff({
  name: "प्रिया शर्मा",
  email: "priya.sharma@jharkhand.gov.in", 
  phone: "+91-9876543211",
  department: "Water Management",
  role: "field_staff",
  assignedArea: "Ranchi Zone 2",
});

storage.createStaff({
  name: "अमित सिंह",
  email: "amit.singh@jharkhand.gov.in",
  phone: "+91-9876543212", 
  department: "Sanitation",
  role: "supervisor",
  assignedArea: "Ranchi Central",
});
