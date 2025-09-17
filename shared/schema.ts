import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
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
  createdAt: true,
  updatedAt: true,
}).extend({
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  imagePath: z.string().optional(),
  videoPath: z.string().optional(),
  reporterName: z.string().min(2, "Name must be at least 2 characters"),
  reporterPhone: z.string().regex(/^\+?[\d\s-()]{10,15}$/, "Invalid phone number format"),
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

// Staff management table
export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  department: text("department").notNull(),
  role: varchar("role").notNull().default("field_staff"), // field_staff, supervisor, etc.
  assignedArea: text("assigned_area"), // Geographic area or specific zones
  isActive: integer("is_active").default(1), // 1 for active, 0 for inactive
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type Staff = typeof staff.$inferSelect;

// Complaint assignments to staff
export const complaintAssignments = pgTable("complaint_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  complaintId: varchar("complaint_id").notNull(),
  staffId: varchar("staff_id").notNull(),
  assignedBy: varchar("assigned_by").notNull(), // Admin user ID
  assignedAt: timestamp("assigned_at").defaultNow(),
  message: text("message"), // Optional message from admin to staff
});

export const insertAssignmentSchema = createInsertSchema(complaintAssignments).omit({
  id: true,
  assignedAt: true,
});

export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof complaintAssignments.$inferSelect;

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

// OTP Verification table
export const otpVerifications = pgTable("otp_verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phoneNumber: text("phone_number").notNull(),
  otp: text("otp").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  verified: integer("verified").default(0), // 0 = not verified, 1 = verified
  attempts: integer("attempts").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOtpVerificationSchema = createInsertSchema(otpVerifications).omit({
  id: true,
  createdAt: true,
});

export type InsertOtpVerification = z.infer<typeof insertOtpVerificationSchema>;
export type OtpVerification = typeof otpVerifications.$inferSelect;
