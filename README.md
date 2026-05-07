# DriveMate Cloud

A modern, full-featured cloud storage and file management application built with React, TypeScript, and Supabase. DriveMate Cloud allows users to securely store, organize, share, and manage their files in the cloud with an intuitive and responsive user interface.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Architecture](#project-architecture)
- [Key Components](#key-components)
- [Authentication](#authentication)
- [Database](#database)
- [Development](#development)
- [Testing](#testing)
- [Building for Production](#building-for-production)

## ✨ Features

### Core Functionality
- **File Management**: Upload, download, delete, and rename files with full CRUD operations
- **Folder Organization**: Create and manage folder hierarchies to organize files efficiently
- **File Sharing**: Share files with others using secure share tokens with link-based access
- **Trash Management**: Soft delete files with a trash/recycle bin for recovery
- **Search Capability**: Search across your files and folders

### User Experience
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Dark/Light Theme**: Toggle between light and dark themes for personalized experience
- **Authentication**: Secure user authentication with email and password
- **Real-time Feedback**: Toast notifications for user actions and errors
- **Multiple View Modes**: Grid and list view options for file browsing

### Advanced Features
- **File Type Icons**: Visual indicators for different file types (documents, images, folders, etc.)
- **File Metadata**: Display file size, type, and creation date
- **User-Specific Storage**: Each user has isolated storage space
- **Session Management**: Secure session handling with automatic cleanup

## 🛠 Tech Stack

### Frontend
- **React 18**: UI library for building interactive components
- **TypeScript**: Type-safe JavaScript for better code quality
- **Vite**: Ultra-fast build tool and development server
- **Tailwind CSS**: Utility-first CSS framework for styling
- **React Router**: Client-side routing for multi-page navigation
- **React Hook Form**: Efficient form state management
- **TanStack Query (React Query)**: Server state management and data fetching
- **Shadcn/ui**: High-quality, customizable UI component library
- **Radix UI**: Unstyled, accessible component primitives
- **Lucide React**: Beautiful, consistent icon library

### Backend & Database
- **Supabase**: Open-source Firebase alternative providing:
  - PostgreSQL database
  - Authentication system
  - Real-time capabilities
  - File storage (Object Storage)
  - API endpoints

### Development Tools
- **ESLint**: Code linting and quality checks
- **Vitest**: Unit testing framework
- **PostCSS**: CSS transformation tool
- **Bun**: Fast JavaScript runtime and package manager

## 📁 Project Structure

```
drivemate-cloud/
├── src/
│   ├── components/
│   │   ├── ui/                 # Shadcn/ui component library
│   │   ├── drive/              # Drive-specific components
│   │   │   ├── DriveTopNav.tsx
│   │   │   └── FileIcon.tsx
│   │   ├── AnimatedBackground.tsx
│   │   ├── NavLink.tsx
│   │   └── ThemeToggle.tsx
│   ├── pages/
│   │   ├── Index.tsx           # Landing/home page
│   │   ├── Auth.tsx            # Authentication page
│   │   ├── Drive.tsx           # Main file management interface
│   │   ├── SharedFile.tsx      # Public file sharing view
│   │   └── NotFound.tsx        # 404 error page
│   ├── hooks/
│   │   ├── useAuth.tsx         # Authentication context and logic
│   │   ├── useTheme.tsx        # Theme management (light/dark)
│   │   ├── use-mobile.tsx      # Mobile detection hook
│   │   └── use-toast.ts        # Toast notification hook
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts       # Supabase client initialization
│   │       ├── mock-client.ts  # Mock client for testing
│   │       └── types.ts        # Type definitions
│   ├── lib/
│   │   ├── format.ts           # Formatting utilities (bytes, dates)
│   │   └── utils.ts            # General utility functions
│   ├── test/
│   │   ├── example.test.ts
│   │   └── setup.ts            # Test environment setup
│   ├── App.tsx                 # Main application component
│   ├── main.tsx                # Entry point
│   ├── App.css
│   └── index.css
├── public/
│   └── robots.txt
├── supabase/
│   ├── config.toml             # Supabase configuration
│   └── migrations/             # Database migrations
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ or Bun runtime
- Supabase account (free tier available)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd drivemate-cloud
   ```

2. **Install dependencies**
   ```bash
   bun install
   # or
   npm install
   ```

3. **Set up Supabase**
   - Create a project at [supabase.com](https://supabase.com)
   - Copy your API credentials
   - Create a `.env.local` file with your Supabase URL and anon key:
     ```
     VITE_SUPABASE_URL=your_supabase_url
     VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
     ```

4. **Run database migrations**
   ```bash
   supabase db push
   ```

5. **Start the development server**
   ```bash
   bun run dev
   # or
   npm run dev
   ```

The application will be available at `http://localhost:5173`

## 📝 Available Scripts

### Development
- `bun run dev` - Start the development server with hot module replacement
- `bun run preview` - Preview the production build locally

### Building
- `bun run build` - Build for production (optimized)
- `bun run build:dev` - Build for development with source maps

### Quality Assurance
- `bun run lint` - Run ESLint to check code quality
- `bun run test` - Run unit tests once
- `bun run test:watch` - Run tests in watch mode for development

## 🏗 Project Architecture

### Pages & Routing

The application uses React Router with the following routes:

- **`/`** - Landing page with project information
- **`/auth`** - Authentication page (login/signup)
- **`/drive`** - Main file management interface
- **`/drive/folder/:folderId`** - Specific folder view
- **`/drive/shared`** - View shared files
- **`/drive/trash`** - Trash/recycle bin
- **`/share/:token`** - Public file sharing link
- **`*`** - 404 Not Found page

### State Management

1. **React Query**: Manages server state and API caching
2. **React Context**: 
   - `AuthContext` - User authentication state
   - `ThemeContext` - Light/dark mode preference
3. **Local State**: Component-level state with `useState`
4. **Form State**: React Hook Form for form management

### Authentication Flow

1. User signs up or logs in via the `/auth` page
2. Supabase validates credentials
3. Session token stored in browser
4. `AuthProvider` context makes user data available throughout the app
5. Protected routes check authentication status
6. Automatic session cleanup on logout

## 🗄 Database

The application uses PostgreSQL via Supabase with the following main tables:

- **`users`** - User accounts and profile information
- **`files`** - File metadata (name, size, type, owner)
- **`folders`** - Folder structure and hierarchy
- **`share_tokens`** - Shared file links
- **`storage`** - Object storage integration for file contents

Database migrations are managed in `supabase/migrations/`

## 🔧 Development

### Code Style
- TypeScript for type safety
- ESLint configuration for consistent code quality
- Tailwind CSS for styling consistency

### Component Development
- Functional components with hooks
- Props interface definitions
- Proper error handling and validation
- Accessibility considerations with Radix UI primitives

### Best Practices
- Keep components focused and single-responsibility
- Use custom hooks to extract reusable logic
- Handle errors gracefully with toast notifications
- Optimize performance with React Query and code splitting

## ✅ Testing

The project uses Vitest for unit testing:

```bash
# Run tests
bun run test

# Watch mode for development
bun run test:watch
```

Test files are located in `src/test/` directory with test setup in `setup.ts`

## 🏭 Building for Production

1. **Build the application**
   ```bash
   bun run build
   ```

2. **Preview the production build**
   ```bash
   bun run preview
   ```

3. **Deploy**
   - The `dist/` folder contains the production build
   - Deploy to Vercel, Netlify, or any static host
   - Ensure environment variables are set on your hosting platform

## 📱 Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## 🤝 Contributing

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support & Troubleshooting

### Common Issues

**Port already in use**
```bash
# Change the port in vite.config.ts or use:
bun run dev -- --port 3000
```

**Supabase connection errors**
- Verify environment variables are set correctly
- Check Supabase project is active
- Ensure API keys have proper permissions

**Build failures**
- Clear node_modules and reinstall: `bun install`
- Check TypeScript errors: Files should compile without errors
- Ensure all environment variables are set

## 🔗 Useful Links

- [Supabase Documentation](https://supabase.com/docs)
- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Vite Guide](https://vitejs.dev/guide)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Shadcn/ui Components](https://ui.shadcn.com)

---

**Built with ❤️ using modern web technologies**
