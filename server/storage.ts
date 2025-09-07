import { type User, type InsertUser, type Complaint, type InsertComplaint, type StatusHistory, type InsertStatusHistory } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  authenticateUser(username: string, password: string): Promise<User | null>;
  
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  getComplaint(complaintId: string): Promise<Complaint | undefined>;
  getAllComplaints(options?: { category?: string; status?: string; limit?: number; offset?: number }): Promise<Complaint[]>;
  updateComplaintStatus(complaintId: string, status: string, userId?: string): Promise<void>;
  
  addStatusHistory(history: InsertStatusHistory): Promise<StatusHistory>;
  getStatusHistory(complaintId: string): Promise<StatusHistory[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private complaints: Map<string, Complaint>;
  private statusHistory: Map<string, StatusHistory[]>;

  constructor() {
    this.users = new Map();
    this.complaints = new Map();
    this.statusHistory = new Map();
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

  async getAllComplaints(options?: { category?: string; status?: string; limit?: number; offset?: number }): Promise<Complaint[]> {
    let complaints = Array.from(this.complaints.values());
    
    if (options?.category) {
      complaints = complaints.filter(c => c.category === options.category);
    }
    
    if (options?.status) {
      complaints = complaints.filter(c => c.status === options.status);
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
}

export const storage = new MemStorage();

// Create default admin user
storage.createUser({
  username: "admin",
  password: "admin123", // In production, this should be hashed
  role: "admin",
  name: "Administrator",
  department: "Municipal Corporation",
});
