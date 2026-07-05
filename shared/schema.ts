import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const complaints = pgTable("complaints", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  complaintId: varchar("complaint_id").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: varchar("category").notNull(),
  city: varchar("city").notNull(),
  address: text("address").notNull(),
  latitude: text("latitude"),
  longitude: text("longitude"),
  imagePath: text("image_path"),
  videoPath: text("video_path"),
  status: varchar("status").notNull().default("Reported"),
  priority: varchar("priority").notNull().default("Normal"), // High, Medium, Normal
  aiAnalysis: text("ai_analysis"), // JSON string containing AI analysis results
  // Merge-related fields
  isMerged: integer("is_merged").default(0), // 0 = original, 1 = merged into another
  mergedIntoId: varchar("merged_into_id"), // ID of the master complaint this was merged into
  mergedComplaintIds: text("merged_complaint_ids"), // JSON array of complaint IDs merged into this one
  mergeReason: text("merge_reason"), // AI reasoning for the merge
  // Spam detection fields
  isSpam: integer("is_spam").default(0), // 0 = legitimate, 1 = detected spam
  spamScore: integer("spam_score").default(0), // 0-100 spam score
  spamReasons: text("spam_reasons"), // JSON array of spam detection reasons
  spamAnalyzedAt: timestamp("spam_analyzed_at"),
  imageValidation: text("image_validation"), // JSON string containing image validation results
  // Reporter details
  reporterName: text("reporter_name").notNull(),
  reporterPhone: text("reporter_phone").notNull(),
  phoneVerified: integer("phone_verified").default(0), // 0 = not verified, 1 = verified
  smsUpdates: integer("sms_updates").default(0), // 0 = not consented, 1 = consented
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const complaintStatusHistory = pgTable("complaint_status_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  complaintId: varchar("complaint_id").notNull(),
  status: varchar("status").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertComplaintSchema = createInsertSchema(complaints).omit({
  id: true,
  complaintId: true,
  phoneVerified: true,
  smsUpdates: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  imagePath: z.string().optional(),
  videoPath: z.string().optional(),
  reporterName: z.string().min(2, "Name must be at least 2 characters"),
  reporterPhone: z.string().regex(/^\+?[\d\s-()]{10,15}$/, "Invalid phone number format"),
  smsUpdates: z.boolean().optional(),
});

export const insertStatusHistorySchema = createInsertSchema(complaintStatusHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertComplaint = z.infer<typeof insertComplaintSchema>;
export type Complaint = typeof complaints.$inferSelect;
export type InsertStatusHistory = z.infer<typeof insertStatusHistorySchema>;
export type StatusHistory = typeof complaintStatusHistory.$inferSelect;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: varchar("role").notNull().default("citizen"),
  name: text("name"),
  department: text("department"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  name: true,
  department: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Enhanced Staff management table
export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  department: text("department").notNull(),
  specialization: text("specialization").notNull(), // Road repair, plumbing, electrical, etc.
  role: varchar("role").notNull().default("field_staff"), // field_staff, supervisor, etc.
  assignedArea: text("assigned_area"), // Geographic area or specific zones
  isActive: integer("is_active").default(1), // 1 for active, 0 for inactive
  isLocked: integer("is_locked").default(0), // 0 = available, 1 = locked to assignment
  currentAssignmentId: varchar("current_assignment_id"), // Current complaint assignment ID
  completedTasks: integer("completed_tasks").default(0),
  rating: decimal("rating", { precision: 3, scale: 2 }).default(sql`0.00`), // Staff rating out of 5
  lastActiveAt: timestamp("last_active_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
  isLocked: true,
  currentAssignmentId: true,
  completedTasks: true,
  rating: true,
  lastActiveAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type Staff = typeof staff.$inferSelect;

// Enhanced Complaint assignments to staff
export const complaintAssignments = pgTable("complaint_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  complaintId: varchar("complaint_id").notNull(),
  staffId: varchar("staff_id").notNull(),
  assignedBy: varchar("assigned_by").notNull(), // Admin user ID
  assignedAt: timestamp("assigned_at").defaultNow(),
  assignmentNotes: text("assignment_notes"), // Instructions from admin to staff
  status: varchar("status").notNull().default("Assigned"), // Assigned, In Progress, Completed
  completedAt: timestamp("completed_at"),
  completionNotes: text("completion_notes"),
  isActive: integer("is_active").default(1), // 1 for active, 0 for reassigned/cancelled
});

export const insertAssignmentSchema = createInsertSchema(complaintAssignments).omit({
  id: true,
  assignedAt: true,
});

export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof complaintAssignments.$inferSelect;

// Progress details for staff assignments
export const assignmentProgress = pgTable("assignment_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignmentId: varchar("assignment_id").notNull(), // FK to complaintAssignments
  fundsNeeded: decimal("funds_needed", { precision: 10, scale: 2 }).default(sql`0.00`),
  estimatedCompletion: timestamp("estimated_completion"),
  progressNotes: text("progress_notes"),
  completionPercentage: integer("completion_percentage").default(0), // 0-100
  challenges: text("challenges"), // Issues faced during work
  nextSteps: text("next_steps"), // Planned next actions
  workImages: text("work_images"), // JSON array of image URLs
  lastUpdate: timestamp("last_update").defaultNow(),
  updatedBy: varchar("updated_by").notNull(), // Staff ID who made the update
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProgressSchema = createInsertSchema(assignmentProgress).omit({
  id: true,
  lastUpdate: true,
  createdAt: true,
});

export type InsertProgress = z.infer<typeof insertProgressSchema>;
export type AssignmentProgress = typeof assignmentProgress.$inferSelect;

// Admin activities log
export const adminActivities = pgTable("admin_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: varchar("admin_id").notNull(), // FK to users table
  activity: varchar("activity").notNull(), // 'assign_staff', 'update_status', 'reject_complaint', etc.
  entityType: varchar("entity_type").notNull(), // 'complaint', 'staff', 'assignment'
  entityId: varchar("entity_id").notNull(), // ID of the affected entity
  description: text("description"), // Human readable description
  metadata: text("metadata"), // JSON for additional data
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAdminActivitySchema = createInsertSchema(adminActivities).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminActivity = z.infer<typeof insertAdminActivitySchema>;
export type AdminActivity = typeof adminActivities.$inferSelect;

// WhatsApp requests table for handling bot interactions
export const whatsappRequests = pgTable("whatsapp_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phoneNumber: text("phone_number").notNull(),
  message: text("message").notNull(),
  requestType: varchar("request_type").notNull(), // 'complaint', 'status_check', 'general'
  complaintId: varchar("complaint_id"), // If related to a specific complaint
  status: varchar("status").notNull().default("pending"), // pending, processed, failed
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertWhatsAppRequestSchema = createInsertSchema(whatsappRequests).omit({
  id: true,
  createdAt: true,
});

export type InsertWhatsAppRequest = z.infer<typeof insertWhatsAppRequestSchema>;
export type WhatsAppRequest = typeof whatsappRequests.$inferSelect;

// OTP verification table for phone number verification
export const otpVerifications = pgTable("otp_verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phoneNumber: text("phone_number").notNull(),
  otpCode: text("otp_code").notNull(),
  verified: integer("verified").default(0), // 0 = not verified, 1 = verified
  attempts: integer("attempts").default(0),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Spam detection patterns table for tracking spam indicators
export const spamDetectionPatterns = pgTable("spam_detection_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patternType: varchar("pattern_type").notNull(), // 'location', 'user', 'content', 'image'
  identifier: text("identifier").notNull(), // phone number, coordinates, content hash, etc.
  detectionCount: integer("detection_count").default(1),
  firstDetectedAt: timestamp("first_detected_at").defaultNow(),
  lastDetectedAt: timestamp("last_detected_at").defaultNow(),
  isBlocked: integer("is_blocked").default(0), // 0 = flagged, 1 = blocked
  severity: varchar("severity").notNull().default("low"), // low, medium, high
  metadata: text("metadata"), // JSON with additional pattern data
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertOtpVerificationSchema = createInsertSchema(otpVerifications).omit({
  id: true,
  createdAt: true,
});

export type InsertOtpVerification = z.infer<typeof insertOtpVerificationSchema>;
export type OtpVerification = typeof otpVerifications.$inferSelect;

export const insertSpamPatternSchema = createInsertSchema(spamDetectionPatterns).omit({
  id: true,
  detectionCount: true,
  firstDetectedAt: true,
  lastDetectedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSpamPattern = z.infer<typeof insertSpamPatternSchema>;
export type SpamDetectionPattern = typeof spamDetectionPatterns.$inferSelect;
