# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a full-stack Government of Jharkhand civic issue reporting platform called "SETU". Citizens can report infrastructure problems (potholes, water logging, garbage, street lights) with photo/video evidence, track complaint status, and officials can manage complaints and staff through an admin dashboard. The system includes multi-language support (Hindi/English), phone OTP verification, WhatsApp integration, and staff assignment features.

## Common Commands

### Development
```bash
# Start development server with hot reloading
npm run dev

# Type checking
npm run check

# Build for production
npm run build

# Start production server
npm run start
```

### Database Operations
```bash
# Push schema changes to database (requires DATABASE_URL)
npm run db:push
```

### Testing & Development
```bash
# Format/lint code (manual since no automated tools configured)
# Use your IDE's TypeScript and ESLint integration
```

## Architecture Overview

### Monorepo Structure
- **`client/`**: React frontend with Vite build system
- **`server/`**: Express.js backend API
- **`shared/`**: Common schemas and types using Drizzle ORM and Zod
- **`attached_assets/`**: Development assets and screenshots

### Technology Stack
- **Frontend**: React 18 + TypeScript, Wouter routing, shadcn/ui components, Tailwind CSS
- **Backend**: Express.js with TypeScript, Multer for file uploads
- **Database**: PostgreSQL with Drizzle ORM (currently using in-memory storage for development)
- **State Management**: TanStack Query + React Context
- **Forms**: React Hook Form with Zod validation

### Data Flow Architecture
1. **Shared Schema Layer** (`shared/schema.ts`): Defines all database tables and validation schemas using Drizzle ORM and Zod
2. **Storage Abstraction** (`server/storage.ts`): IStorage interface with MemStorage implementation for development
3. **API Layer** (`server/routes.ts`): RESTful endpoints with authentication middleware
4. **Frontend State** (`client/src/lib/queryClient.ts`): TanStack Query for server state management

### Key Features Architecture
- **Multi-language System**: Custom translation layer supporting Hindi (default) and English
- **File Upload System**: Multer-based with image (5MB) and video (20MB) limits, stored in `server/uploads/`
- **Authentication**: Session-based auth for admin users, OTP verification for citizens
- **Status Tracking**: Comprehensive complaint lifecycle: Reported → Verified → Assigned → Resolved

### API Endpoints Structure
```
Public:
- POST /api/complaints - Submit complaint with file upload
- GET /api/complaints/:id - Track complaint status
- POST /api/otp/send - Send OTP for phone verification
- POST /api/otp/verify - Verify phone OTP

Admin (requires authentication):
- POST /api/auth/login - Admin login
- GET /api/complaints - List all complaints with filters
- PUT /api/complaints/:id/status - Update complaint status
- GET/POST/PUT/DELETE /api/staff - Staff CRUD operations
- POST /api/complaints/:id/assign - Assign complaints to staff
- GET /api/export/daily - Export daily reports

WhatsApp Integration:
- POST /api/whatsapp/webhook - Handle WhatsApp bot messages
```

### Database Schema (Drizzle ORM)
Core tables defined in `shared/schema.ts`:
- **complaints**: Main complaint records with file paths and status
- **complaintStatusHistory**: Status change tracking
- **users**: Admin/staff user accounts
- **staff**: Field staff management with area assignments
- **complaintAssignments**: Complaint-to-staff assignments
- **whatsappRequests**: WhatsApp bot integration logs
- **otpVerifications**: Phone number verification system

### Component Architecture
- **Layout**: Header component with language switcher and navigation
- **Pages**: React components for each route (home, report-issue, track-complaint, admin-dashboard)
- **UI Components**: shadcn/ui components in `client/src/components/ui/`
- **Hooks**: Custom hooks for language, admin state, mobile detection, and toast notifications

## Important Development Notes

### Environment Setup
- **Development Mode**: Uses in-memory storage (MemStorage class)
- **Production Mode**: Requires DATABASE_URL for PostgreSQL connection
- **File Uploads**: Stored in `server/uploads/` directory (auto-created)
- **Session Secret**: Uses `SESSION_SECRET` environment variable (defaults to demo key)

### Language & Localization
- Primary language is Hindi with English translations
- Translation keys are Hindi phrases, English translations in `client/src/lib/translations.ts`
- Language preference persists in localStorage
- Use `useLanguage()` hook to access translations

### Authentication Flow
- **Citizens**: Phone OTP verification (6-digit code, 5-minute expiry)
- **Admins**: Username/password login with session management
- **Default Admin**: username: "admin", password: "admin123"
- Sessions configured for 24-hour expiry

### File Handling
- **Upload Restrictions**: Images (image/*), Videos (video/*) only
- **File Size Limits**: Images 5MB, Videos 20MB
- **File Storage**: Local filesystem in `server/uploads/`
- **Frontend Access**: Files served via `/uploads/*` route

### Database Development Pattern
- **Current**: MemStorage class in `server/storage.ts` with Maps
- **Production Ready**: Database configuration exists, switch by setting DATABASE_URL
- **Schema Migrations**: Use `npm run db:push` when DATABASE_URL is set
- **Sample Data**: Default admin and staff members auto-created

### TypeScript Configuration
- **Strict Mode**: Enabled with comprehensive type checking
- **Path Aliases**: `@/*` for client, `@shared/*` for shared types
- **ES Modules**: Full ESM setup with `"type": "module"` in package.json

## Key Integration Points

### Adding New Complaint Categories
1. Update category options in form components
2. Add translations to `client/src/lib/translations.ts`
3. Update validation in `shared/schema.ts` if needed

### Database Migration
1. Set `DATABASE_URL` environment variable
2. Modify schema in `shared/schema.ts`
3. Run `npm run db:push` to apply changes
4. Update MemStorage class to match if maintaining development mode

### Adding API Endpoints
1. Add route in `server/routes.ts`
2. Update IStorage interface in `server/storage.ts`
3. Implement method in MemStorage class
4. Add frontend query hooks using TanStack Query

### UI Component Integration
- Uses shadcn/ui component system with `components.json` configuration
- Install new components with `npx shadcn@latest add <component>`
- Components use Radix UI primitives with Tailwind CSS styling
- Government branding colors defined in Tailwind config

## Troubleshooting

### Common Issues
- **File Upload Errors**: Check `server/uploads/` directory exists and permissions
- **Database Connection**: Ensure DATABASE_URL is properly formatted PostgreSQL connection string
- **OTP Development**: OTP codes are logged to console in development mode
- **Session Issues**: Clear browser storage and restart server for session problems

### Development vs Production
- **Storage**: MemStorage (dev) vs PostgreSQL (prod)
- **OTP**: Console logging (dev) vs SMS service integration (prod)
- **File Serving**: Local filesystem in both modes
- **Admin Credentials**: Same demo credentials work in both modes