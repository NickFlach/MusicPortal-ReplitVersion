# Decentralized Music Platform

## Project Overview
A cutting-edge decentralized music platform transitioning from IPFS to Replit Object Storage for improved performance and user experience. The platform features individual user storage buckets for MP3 files, real-time music streaming, and comprehensive user management.

## Recent Changes
- **2025-01-16**: Successfully activated music intelligence system (Lumira AI) with OpenAI integration
- **2025-01-16**: Rolled back landing page to stable Ninja-Portal.com version with enhanced UI
- **2025-01-16**: Migrated from IPFS to Replit Object Storage for MP3 file storage
- Added individual user bucket support for personalized storage
- Updated database schema to support Replit Object Storage file references
- Implemented new storage service layer for Replit Object Storage integration
- Added AI health monitoring endpoint for real-time system status display

## Project Architecture

### Core Technologies
- **Frontend**: React with TypeScript, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Storage**: Replit Object Storage (migrated from IPFS)
- **Authentication**: Wallet-based authentication with Wagmi
- **Real-time**: WebSocket integration for live features

### Database Schema
- `users`: User profiles with wallet addresses
- `songs`: Track metadata with Replit Object Storage file references
- `playlists`: User-created playlists
- `loves`: Track favorites system
- `recently_played`: Listening history
- `user_rewards`: Gamification system

### Storage Architecture
- **Individual User Buckets**: Each user gets their own Object Storage bucket
- **Bucket Naming**: Format: `music-platform-user-{userAddress}`
- **File Organization**: MP3 files stored with metadata and proper naming
- **Access Control**: User-specific bucket access with secure file operations

### Key Features
- Individual user storage buckets for MP3 files
- Real-time music streaming and playback
- Wallet-based user authentication
- Social features (following, favorites, playlists)
- Admin dashboard for platform management
- Multi-language support with react-intl
- Responsive design for all devices

## User Preferences
- **Storage**: Prefer Replit Object Storage over IPFS for better reliability
- **Architecture**: User-specific storage buckets for better organization
- **Performance**: Focus on fast file upload/download speeds
- **User Experience**: Seamless transition from IPFS without data loss

## Development Guidelines
- Follow the fullstack_js development guidelines
- Use Replit Object Storage SDK for all file operations
- Maintain user bucket isolation and security
- Implement proper error handling for storage operations
- Update database references when migrating from IPFS hashes to storage keys