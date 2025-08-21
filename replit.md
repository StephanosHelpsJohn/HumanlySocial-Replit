# HumanlySocial - Marketing & Content Management Platform

## Overview

HumanlySocial is a comprehensive marketing and content management platform designed to streamline Instagram marketing, connect brands with UGC (User Generated Content) creators, and provide AI-powered analytics. The platform serves as an all-in-one solution for organizations to manage their social media presence, collaborate with content creators, handle media assets, and gain insights through advanced analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (December 2024)

### Instagram API Integration - Real OAuth and Posting Capabilities (December 21, 2024)
- **OAuth Authentication**: Full Instagram OAuth flow using passport-instagram strategy
- **Account Management**: Connect/disconnect Instagram accounts with token management
- **Real Posting**: Direct image posting to Instagram with caption support
- **Image Processing**: Automatic image optimization using Sharp (1080x1080, JPEG)
- **Post Tracking**: Complete post lifecycle management (draft, published, failed)
- **Frontend Pages**: New Instagram management page (/instagram) and connection result page
- **Database Schema**: Updated with instagram_accounts table and enhanced posts table
- **Security**: Organization-based access control with role-based permissions
- **Token Refresh**: Automatic access token refresh functionality
- **Analytics Integration**: Instagram metrics collection and display

### Brand Redesign - Humanly Social Style Guide Implementation
- **Color Palette**: Updated to use Voltage Blue (#52B2FF), Juicy Orange (#FF6A00), Electric Violet (#5D00FF), Bubblegum Pink (#FF8AD8), Off-White (#F8F5F2), Deep Space (#1A1A1A)
- **Typography**: Implemented Titan One for headlines/hero text and Poppins for body text
- **Design Philosophy**: Confident, bubbly, maximalist aesthetic with bold borders, drop shadows, and vibrant gradients
- **Landing Page**: Redesigned with animated gradients, playful copy ("Your New Obsession Has Arrived"), and bold CTAs
- **Navigation**: Updated header with rounded elements, new brand colors, and improved organization switcher
- **Components**: Added card styling with thick borders and color-clash shadows matching the brand guide

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Modern React application built with TypeScript for type safety
- **Vite**: Fast build tool and development server optimized for modern web development
- **Wouter**: Lightweight client-side routing solution
- **shadcn/ui**: Component library built on Radix UI primitives with Tailwind CSS styling
- **TanStack Query**: Server state management for data fetching, caching, and synchronization
- **Zustand**: Client-side state management with persistence for user preferences and organization context

### Backend Architecture
- **Express.js**: RESTful API server with TypeScript support
- **Drizzle ORM**: Type-safe database operations with PostgreSQL
- **Session-based Authentication**: Secure authentication using Replit's OpenID Connect integration
- **Multi-tenant Organization System**: Role-based access control with organization isolation

### Data Storage Solutions
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Google Cloud Storage**: Object storage for media assets with custom ACL (Access Control List) policies
- **Session Store**: PostgreSQL-based session storage for authentication persistence

### Authentication and Authorization
- **Replit Auth Integration**: OpenID Connect authentication with automatic user provisioning
- **Role-based Access Control**: Hierarchical permissions (superadmin, org_admin, manager, contributor, viewer, creator)
- **Organization-based Isolation**: Multi-tenant architecture with secure data separation
- **Session Management**: Secure session handling with automatic cleanup

### External Service Integrations
- **Instagram Basic Display API**: Full OAuth authentication and posting capabilities
- **Google Cloud Storage**: Media asset storage with fine-grained access control
- **Replit Sidecar**: Service account authentication for GCS operations
- **Uppy File Uploader**: Modern file upload interface with drag-and-drop support
- **Socket.IO**: Real-time messaging capabilities for chat functionality
- **AI Services**: Placeholder integration for generating analytics reports and insights
- **Sharp Image Processing**: Automatic image optimization for Instagram requirements

### Core Features Architecture
- **Multi-organization Support**: Users can belong to multiple organizations with different roles
- **Instagram Integration**: Full OAuth authentication, account management, and direct posting
- **Creator Management**: Complete lifecycle management for UGC creators (discovery, approval, collaboration)
- **Media Library**: Centralized asset management with metadata and access control
- **Analytics Dashboard**: Metrics visualization and AI-powered insights
- **Real-time Messaging**: Chat system for creator-brand communication
- **Content Strategy Tools**: Planning and management tools for social media campaigns
- **Post Management**: Complete Instagram post lifecycle with status tracking and analytics

The application follows a monorepo structure with clear separation between client, server, and shared code. The shared schema ensures type consistency across the full stack, while the modular component architecture supports scalability and maintainability.

## External Dependencies

- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **@google-cloud/storage**: Google Cloud Storage SDK for media asset management
- **@tanstack/react-query**: Server state management and data fetching
- **@radix-ui/react-***: Accessible UI component primitives
- **@uppy/core**: File upload functionality with cloud storage integration
- **drizzle-orm**: Type-safe database ORM for PostgreSQL
- **express**: Node.js web application framework
- **passport**: Authentication middleware for Express
- **socket.io**: Real-time bidirectional communication
- **tailwindcss**: Utility-first CSS framework
- **typescript**: Static type checking
- **vite**: Build tool and development server
- **wouter**: Lightweight routing for React applications
- **zustand**: State management library with persistence