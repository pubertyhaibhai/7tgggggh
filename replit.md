# Musket - AI Chat Interface

## Overview

Musket is a Next.js-based AI chat application that provides a minimal yet feature-rich interface for interacting with AI models. The application supports multiple interaction modes including text chat, deep research capabilities, YouTube content downloading, and image generation. Built with TypeScript and Tailwind CSS, it offers a modern, responsive design with real-time progress tracking and task management capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: Next.js 14.2.5 with App Router architecture
- **Language**: TypeScript 5.3.3 for type safety
- **Styling**: Tailwind CSS 3.4.3 for responsive design
- **Animations**: Framer Motion 11.18.2 for smooth UI transitions
- **State Management**: React hooks with Context API for global state (TaskProgressContext)

### Component Structure
- **Modular Design**: Separated components for different features (Composer, MessageList, TopBar, Drawer, etc.)
- **Specialized Components**: Dedicated components for YouTube downloading, image generation, and progress tracking
- **Responsive Layout**: Mobile-first design with adaptive navigation

### API Architecture
- **RESTful Endpoints**: Clean API structure with dedicated routes for different functionalities
- **Server-Sent Events**: Real-time communication for progress tracking during long-running tasks
- **File Handling**: Multipart form data processing for file uploads
- **Streaming Responses**: Support for streaming AI responses and progress updates

### Data Storage
- **Local Storage**: Client-side persistence for chat history and user preferences
- **File System**: Server-side file storage for downloads and generated content
- **Memory Management**: In-memory message history with configurable limits

### AI Integration
- **Multi-Model Support**: Integration with Gemini models for different use cases
- **Guardrails**: Built-in content filtering and response validation
- **Context Management**: Maintains conversation context with recent message history
- **Task Routing**: Intelligent routing to different AI capabilities based on user intent

## External Dependencies

### Core Dependencies
- **React/Next.js Ecosystem**: react@18.2.0, next@14.2.5, react-dom@18.2.0
- **Animation Library**: framer-motion@^11.18.2 for UI animations
- **PDF Generation**: jspdf@^3.0.2 for document creation
- **File Operations**: fs-extra@^11.3.1 for enhanced file system operations
- **Web Scraping**: html2canvas@^1.4.1 for screenshot capabilities
- **Network Requests**: node-fetch@^3.3.2 for server-side HTTP requests

### Development Tools
- **TypeScript**: Full TypeScript support with custom path mappings
- **CSS Framework**: Tailwind CSS with PostCSS and Autoprefixer
- **Build Tools**: Next.js built-in bundling and optimization

### Third-Party Services
- **Google Gemini API**: Primary AI model for chat responses and content generation
- **Google Search API**: Web search capabilities for research tasks
- **Pollinations AI**: Free image generation service
- **YouTube**: Content downloading and processing capabilities

### Environment Variables Required
- `GEMINI_KEY_1` / `GEMINI_KEY_2`: Google Gemini API keys
- `IMAGE_GEMINI_API_KEY`: Dedicated key for image generation tasks
- `GOOGLE_SEARCH_API_KEY`: Google Custom Search API key

### Performance Optimizations
- **Caching Strategy**: No-cache headers for development, configurable for production
- **Code Splitting**: Next.js automatic code splitting for optimal loading
- **Image Optimization**: Next.js built-in image optimization
- **Bundle Analysis**: Optimized imports and tree-shaking