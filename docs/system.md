# Multi.AI System Architecture

The diagram is simplified for a college presentation slide. It shows the
platform's main components and integrations; AI agents are part of their
respective services, not separate microservices.

```mermaid
flowchart LR
    U[Candidate] --> UI["React Web App"]
    UI <-->|"Google sign-in"| FB["Firebase Authentication"]
    UI -->|"REST API"| GW["API Gateway<br/>Express"]

    subgraph Backend["Backend Microservices"]
        direction TB
        AUTH["Auth Service"]
        RES["Resume Service<br/>PDF analysis"]
        INT["Interview Service<br/>AI interview + feedback"]
        ROAD["Roadmap Service<br/>Personalized learning"]
        BILL["Billing Service<br/>Payments"]
    end

    GW --> AUTH
    GW --> RES
    GW --> INT
    GW --> ROAD
    GW --> BILL

    AUTH -->|"verify identity"| FB
    GW -. "sessions" .-> REDIS[("Redis<br/>Sessions + cache")]
    AUTH -. "sessions" .-> REDIS
    RES -. "cache" .-> REDIS
    INT -. "cache" .-> REDIS
    ROAD -. "cache" .-> REDIS

    AUTH --> DB[("MongoDB<br/>Persistent data")]
    RES --> DB
    INT --> DB
    ROAD --> DB
    BILL --> DB

    RES -->|"AI analysis"| GROQ["Groq LLM"]
    INT -->|"questions + feedback"| GROQ
    ROAD -->|"roadmap generation"| GROQ
    ROAD --> YT["YouTube Data API"]
    BILL --> RZ["Razorpay"]

    classDef client fill:#e8f1ff,stroke:#3674c5,color:#142b4a
    classDef backend fill:#eaf7ed,stroke:#3a8b50,color:#15391e
    classDef data fill:#fff4dc,stroke:#c58a16,color:#4a340b
    classDef external fill:#f4eaff,stroke:#8752b5,color:#321d45
    class U,UI client
    class GW,AUTH,RES,INT,ROAD,BILL backend
    class REDIS,DB data
    class FB,GROQ,YT,RZ external
```

## Slide summary

- **Frontend:** React web app for authentication, interviews, resumes,
  roadmaps, and billing.
- **Gateway:** Central Express entry point routes API requests and checks
  sessions for protected services.
- **Services:** Auth, Resume, Interview, Roadmap, and Billing services handle
  their own domain responsibilities.
- **Data and integrations:** MongoDB stores persistent records; Redis supports
  sessions and caching; Firebase, Groq, YouTube, and Razorpay provide external
  capabilities.

Each service connects to MongoDB using its configured `MONGODB_URL`; the
diagram groups the database connections for readability.
