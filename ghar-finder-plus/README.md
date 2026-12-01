# GharKhoj - Property Management System

This is a comprehensive property management and rental platform built with React, TypeScript, and Supabase.

## Features

- Property listing and management
- User authentication and role-based access
- Admin dashboard with comprehensive management tools
- Tenant and landlord portals
- Invoice and payment management
- Usage tracking and analytics

## How to edit this code

You can work with this project using your preferred IDE by cloning this repository and making changes locally.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Supabase (Database & Authentication)

## How can I deploy this project?

You can deploy this project using various platforms like Vercel, Netlify, or any other hosting service that supports React applications.

## Database Setup

This project uses Supabase as the backend database. Make sure to:

1. Set up your Supabase project
2. Configure environment variables
3. Run the database migrations located in the `supabase/migrations` folder

## Backend API and Testing

The backend API lives in the `backend/` folder and is built with ASP.NET Core. It includes a comprehensive test suite under `backend.Tests/`.

### Testing environment

- A dedicated Testing environment config is available at <mcfile name="appsettings.Testing.json" path="backend/appsettings.Testing.json"></mcfile>.
- This config sets `SkipStartupTasks=true`, which instructs the application to skip DB migrations, seeding, and disables DB-dependent middlewares during tests, ensuring fast and deterministic test runs even without a database.
- The test harness automatically sets the environment to `Testing` via <mcfile name="CustomWebApplicationFactory.cs" path="backend.Tests/Infrastructure/CustomWebApplicationFactory.cs"></mcfile>, so no extra setup is required when running `dotnet test`.

Key runtime behavior:

- When `SkipStartupTasks` is true, the application avoids running heavy startup work and wraps custom middlewares to prevent DB access. See <mcfile name="Program.cs" path="backend/Program.cs"></mcfile> for how this flag is read and applied.
- Tests replace the EF Core `DbContext` with an InMemory provider, so no external DB is needed.

### How to run tests

```
dotnet restore backend.Tests/backend.Tests.csproj
dotnet test backend.Tests/backend.Tests.csproj -v minimal
```

The test suite should pass without requiring a database.

### Notes for contributors

- Keep controllers thin and put business logic in the service layer.
- Do not add `[Authorize(Policy = "*")]` attributes to controllers; use `[Authorize]` only.
- If you add new DB-dependent middleware or startup tasks, ensure they are guarded behind `SkipStartupTasks` so tests remain database-independent.
