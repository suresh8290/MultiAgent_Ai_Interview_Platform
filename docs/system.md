# 🏗️ Multi.AI | System Architecture

### From candidate to AI-powered career preparation

```mermaid
flowchart LR
    C(["🎓 Candidate"]) --> WEB["💻 Multi.AI Web App<br/>React"]
    WEB -->|"API requests"| API["🚦 API Gateway<br/>Express"]
    WEB -. "Google sign-in" .-> FIREBASE["🔐 Firebase Auth"]

    subgraph SERVICES["⚙️ BACKEND SERVICES"]
        direction TB
        AUTH["🔐 Auth"]
        RESUME["📄 Resume AI"]
        INTERVIEW["🎤 Interview AI"]
        ROADMAP["🗺️ Roadmap AI"]
        BILLING["💳 Billing"]
    end

    API --> AUTH
    API --> RESUME
    API --> INTERVIEW
    API --> ROADMAP
    API --> BILLING

    AUTH -. "verify identity" .-> FIREBASE

    subgraph DATA["🗄️ DATA"]
        direction TB
        MONGO[("MongoDB<br/>Persistent records")]
        REDIS[("Redis<br/>Sessions + cache")]
    end

    AUTH --> MONGO
    RESUME --> MONGO
    INTERVIEW --> MONGO
    ROADMAP --> MONGO
    BILLING --> MONGO

    API -. "session lookup" .-> REDIS
    AUTH -. "sessions" .-> REDIS
    RESUME -. "cache" .-> REDIS
    INTERVIEW -. "cache" .-> REDIS
    ROADMAP -. "cache" .-> REDIS

    subgraph EXTERNAL["✨ AI & EXTERNAL SERVICES"]
        direction TB
        GROQ["🤖 Groq LLM"]
        YOUTUBE["▶️ YouTube API"]
        RAZORPAY["💰 Razorpay"]
    end

    RESUME -->|"resume analysis"| GROQ
    INTERVIEW -->|"questions + feedback"| GROQ
    ROADMAP -->|"learning plans"| GROQ
    ROADMAP --> YOUTUBE
    BILLING --> RAZORPAY

    classDef client fill:#e8f1ff,stroke:#3973b9,color:#17365d,stroke-width:2px
    classDef gateway fill:#dcecff,stroke:#3973b9,color:#17365d,stroke-width:2px
    classDef service fill:#e8f5e9,stroke:#4d8b57,color:#214d29,stroke-width:2px
    classDef data fill:#fff3d6,stroke:#c58a16,color:#5b4000,stroke-width:2px
    classDef external fill:#f1e7fa,stroke:#8752b5,color:#43235d,stroke-width:2px

    class C,WEB client
    class API gateway
    class AUTH,RESUME,INTERVIEW,ROADMAP,BILLING service
    class MONGO,REDIS data
    class FIREBASE,GROQ,YOUTUBE,RAZORPAY external
    style SERVICES fill:#f4fbf4,stroke:#4d8b57,stroke-width:2px
    style DATA fill:#fffbef,stroke:#c58a16,stroke-width:2px
    style EXTERNAL fill:#faf5ff,stroke:#8752b5,stroke-width:2px
```

> **Simple flow:** Candidate → Web App → API Gateway → AI-powered services → Results

**Color key:** 🔵 App & gateway · 🟢 Backend services · 🟡 Data · 🟣 External tools

*Each service uses its configured MongoDB connection. The AI agents run inside
their respective services; they are not separate microservices.*
