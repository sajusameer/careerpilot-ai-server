# CareerPilot AI Server

The official, production-ready backend API service for **CareerPilot AI**, a Full-Stack Agentic AI Career Guidance and Optimization Platform. This server provides robust REST endpoints, session-based authentication (supporting Google OAuth and email/password), Gemini AI-powered resume auditing and career roadmap recommendations, MongoDB integration, and secure file uploads.

---

## Live API
- **Base URL**: `https://careerpilot-ai-server.onrender.com`

## Health Check
- **Endpoint**: `https://careerpilot-ai-server.onrender.com/api/health`

### Purpose
The health check endpoint provides real-time monitoring of the API's operational state. It is used by Render Web Services to perform automatic liveness probes and exposes:
- **`status`**: Current API health state (`OK`).
- **`timestamp`**: Current server date-time (ISO format).
- **`uptime`**: Process duration in seconds.
- **`env`**: Target node execution environment (e.g., `production`).
- **`database`**: The active connection status to MongoDB (`connected`, `connecting`, `disconnected`).

---

## Key Features

1. **Robust Authentication (Better Auth)**:
   - Dynamic session management with secure cross-origin cookie attributes (`SameSite=None` and `Secure`).
   - Standard email/password registration and login.
   - Singe-click **Demo Login** credentials.
   - Production-ready **Google OAuth 2.0** integration.
   
2. **AI Resume Auditing (Google Gemini API)**:
   - Processes pasted plain text resumes.
   - Multer-driven multipart form file uploads supporting PDF and image formats.
   - Remote resume downloads protected by server-side SSRF URL filters.
   - Generates ATS score dials, soft/technical skill gap audits, and roadmap recommendations using Gemini Flash 2.0.

3. **Career Recommendation Engine**:
   - Analyzes skills, experience, education, goals, and interests to generate target roles and milestone maps.
   - Interactive recommendation refinement (chat-style modification).
   - User feedback logs (helpfulness score) and detailed recommendation history logs.

4. **Public & Protected Career Resources**:
   - Open GET endpoints for public exploration with search, pagination, category filters, and sorting.
   - Secure POST/PUT/DELETE operations restricted to authenticated users and validated resource owners.

---

## Tech Stack

| Category | Technology |
| :--- | :--- |
| **Runtime** | Node.js (v18+) |
| **Framework** | Express.js (v5) |
| **Language** | TypeScript (v5) |
| **Database** | MongoDB |
| **ODM** | Mongoose (v9) |
| **Authentication** | Better Auth (v1) |
| **AI Engine** | Google Gemini API (via `@google/genai` v2) |
| **File Uploads** | Multer (v2) |
| **Security** | CORS (v2), SSRF safe-fetch filters, Express Trust Proxy |
| **Development** | ts-node-dev |

---

## Project Architecture

The server adheres to a clean, layered service-oriented design pattern:

```mermaid
graph TD
    Client[Client Browser] -->|HTTP Request| Routes[API Routes]
    Routes -->|Validation / Guard| Middleware[Auth Middleware]
    Middleware -->|Execution Handler| Controllers[Controllers]
    Controllers -->|Business Logic| Services[AI & Database Services]
    Services -->|Data Object Mapping| Models[Mongoose Models]
    Models -->|Query / Mutate| DB[(MongoDB)]
```

- **Routes**: Registers endpoints and attaches appropriate HTTP method routers.
- **Middleware**: Validates active Better Auth sessions (`requireAuth`, `optionalAuth`) and intercepts Multer upload limits.
- **Controllers**: Parses incoming request params/body/file metadata, calls corresponding services, and structures JSON responses.
- **Services**: Interfaces with remote APIs (Gemini Flash) and database layers.
- **Models**: Defines schemas, validations, and indexes for database documents.

---

## Folder Structure

```text
careerpilot-ai-server/
├── src/
│   ├── config/              # Database connection & Better Auth settings
│   │   ├── auth.ts
│   │   └── db.ts
│   ├── controllers/         # Request handling & payload parsing
│   │   ├── career.controller.ts
│   │   ├── health.controller.ts
│   │   ├── resource.controller.ts
│   │   └── resume.controller.ts
│   ├── middleware/          # Route guards & file upload limits
│   │   └── auth.middleware.ts
│   ├── models/              # Mongoose schema definitions
│   │   ├── career-recommendation.model.ts
│   │   ├── career-resource.model.ts
│   │   └── resume-analysis.model.ts
│   ├── routes/              # Express API endpoints mapping
│   │   ├── career.routes.ts
│   │   ├── gemini-test.routes.ts
│   │   ├── health.routes.ts
│   │   ├── index.ts
│   │   ├── resource.routes.ts
│   │   └── resume.routes.ts
│   ├── services/            # Database transactions & Gemini API services
│   │   ├── career.service.ts
│   │   └── gemini.service.ts
│   ├── utils/               # SSRF helper utilities
│   │   └── ssrf.ts
│   └── index.ts             # Server entry point
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## API Reference

### Health & Diagnostics
- `GET /api/health` - Inspect API and database connection states.
- `GET /api/gemini-test` - Perform a simple connection test to the Google Gemini API.

### Authentication (Better Auth)
- `ANY /api/auth/*` - Standard Better Auth routes (signup, signin, signout, social callback, get-session).

### Resume Analyzer
- `POST /api/resume/analyze` - Analyze a resume. Supports pasted text, PDF/image file uploads, or remote URLs. *(Optional Auth)*
- `GET /api/resume/analyses` - Get a history of analyses created by the authenticated user. *(Auth Required)*
- `GET /api/resume/analyses/:id` - Fetch details of a specific previous analysis. *(Auth Required)*

### Career Recommendation
- `POST /api/career/recommend` - Generate a list of career pathways, skill gaps, roadmaps, and projects. *(Optional Auth)*
- `POST /api/career/recommend/refine` - Refine recommendations using feedback. *(Optional Auth)*
- `GET /api/career/recommendations/history` - Get recommendation history. *(Auth Required)*
- `GET /api/career/recommendations/:id` - Fetch details of a specific previous recommendation. *(Auth Required)*
- `POST /api/career/recommendations/:id/feedback` - Log helpfulness feedback. *(Auth Required)*

### Career Resources CRUD
- `GET /api/resources` - Get career resources (supports search, sort, pagination, category/experience filters). *(Public)*
- `GET /api/resources/:id` - Get resource details by ID. *(Public)*
- `POST /api/resources` - Add a career resource. *(Auth Required)*
- `PUT /api/resources/:id` - Update a career resource. *(Auth Required; Owner-only)*
- `DELETE /api/resources/:id` - Delete a career resource. *(Auth Required; Owner-only)*

---

## Environment Variables Configuration

To run this project, create a `.env` file in the root directory and define the following variables:

```properties
PORT=5000
NODE_ENV=production
MONGODB_URI=your_mongodb_connection_uri
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=https://careerpilot-ai-server.onrender.com/api/auth
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GEMINI_API_KEY=your_gemini_api_key
FRONTEND_URL=https://careerpilot-ai-delta-sage.vercel.app
```

---

## Production Deployment on Render

1. Create a new **Web Service** on Render connected to this repository.
2. In the configuration settings:
   - **Environment**: `Node`
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Start Command**: `npm start`
3. Add the environment variables listed in `.env.example` to the Render Service Dashboard.
