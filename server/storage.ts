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
  type InsertOtpVerification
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
    
    const complaint: Complaint = {
      ...insertComplaint,
      id,
      complaintId,
      status: "Reported",
      latitude: insertComplaint.latitude || null,
      longitude: insertComplaint.longitude || null,
      imagePath: insertComplaint.imagePath || null,
      videoPath: insertComplaint.videoPath || null,
      phoneVerified: 1, // Mark as verified since OTP process completed
      createdAt: now,
      updatedAt: now,
    };
    
    this.complaints.set(complaintId, complaint);
    
    // Add initial status history
    await this.addStatusHistory({
      complaintId,
      status: "Reported",
      description: "Complaint has been successfully submitted and is under review.",
    });
    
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

  async updateComplaintStatus(complaintId: string, status: string, userId?: string): Promise<void> {
    const complaint = this.complaints.get(complaintId);
    if (complaint) {
      complaint.status = status;
      complaint.updatedAt = new Date();
      this.complaints.set(complaintId, complaint);
      
      // Add status history entry
      await this.addStatusHistory({
        complaintId,
        status,
        description: `Status updated to ${status}${userId ? ` by official` : ''}`,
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
    
    // Check if OTP is expired
    if (new Date() > new Date(otpVerification.expiresAt)) {
      this.otpVerifications.delete(phoneNumber);
      return false;
    }
    
    // Check if OTP matches
    if (otpVerification.otp === otpCode) {
      otpVerification.verified = 1;
      this.otpVerifications.set(phoneNumber, otpVerification);
      return true;
    }
    
    return false;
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
