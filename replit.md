# Government Civic Issue Reporting Platform - Jharkhand

## Overview

This is a full-stack web application for the Government of Jharkhand's civic issue reporting platform. The system allows citizens to report infrastructure issues like potholes, water logging, garbage, and street lighting problems. Citizens can submit complaints with photos/videos, track their status, and receive updates on resolution progress. The platform provides both Hindi and English language support to serve the diverse population of Jharkhand.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **UI Framework**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom design tokens for government branding
- **State Management**: TanStack Query for server state and React Context for global state (language preferences)
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Internationalization**: Custom translation system supporting Hindi (default) and English

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **File Upload**: Multer middleware for handling image and video uploads
- **Storage Strategy**: In-memory storage with interface abstraction for future database integration
- **API Design**: RESTful endpoints for complaint submission, tracking, and status updates
- **Development Server**: Vite integration for hot module replacement in development

### Data Storage Solutions
- **Current Implementation**: In-memory storage using Maps for development/testing
- **Database Ready**: Drizzle ORM configured for PostgreSQL with Neon Database
- **Schema Design**: Complaints table with status history tracking
- **File Storage**: Local filesystem storage for uploaded media files
- **Migration Support**: Drizzle Kit for database schema migrations

### Authentication and Authorization
- **Current State**: No authentication implemented (citizen portal focused)
- **Session Management**: Connect-pg-simple configured for future PostgreSQL session storage
- **Security Considerations**: File upload restrictions and validation in place

### External Dependencies
- **Database**: Neon Database (PostgreSQL) configured but not actively used
- **File Upload**: Local filesystem storage in server/uploads directory
- **UI Components**: Radix UI for accessible component primitives
- **Form Validation**: Zod for runtime type checking and validation
- **Date Handling**: date-fns for date formatting and manipulation
- **Development Tools**: Replit integration for development environment

### Key Features
- **Multi-language Support**: Hindi (primary) and English with persistent user preference
- **File Upload System**: Support for images (5MB limit) and videos (20MB limit)
- **GPS Integration**: Location detection with manual override capability
- **Status Tracking**: Comprehensive complaint tracking with status history
- **Responsive Design**: Mobile-first approach with government branding
- **Government Identity**: Jharkhand state branding with official color scheme

### API Endpoints
- `POST /api/complaints` - Submit new complaints with file attachments
- `GET /api/complaints/:id` - Retrieve complaint details and status history
- `GET /uploads/*` - Serve uploaded media files

### Build and Deployment
- **Development**: `npm run dev` with hot reloading via Vite
- **Production Build**: `npm run build` creates optimized bundles
- **Database Operations**: `npm run db:push` for schema synchronization