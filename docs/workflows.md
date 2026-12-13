# Application Workflows

This document describes the current request and data flows implemented by the
frontend, API Gateway, microservices, MongoDB, Redis, and external providers.

## 1. Google sign-in and authenticated requests

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant Firebase as Firebase Auth
    participant Gateway as API Gateway
    participant Auth as Auth Service
    participant Mongo as MongoDB
    participant Redis

    User->>UI: Select Continue with Google
    UI->>Firebase: signInWithPopup
    Firebase-->>UI: Firebase user
    UI->>Firebase: getIdToken
    Firebase-->>UI: ID token
    UI->>Gateway: POST /api/auth/login with token
    Gateway->>Auth: Proxy /login
    Auth->>Firebase: verifyIdToken(token)
    Firebase-->>Auth: Verified identity
    Auth->>Mongo: Find user by firebaseUid
    alt First sign-in
        Mongo-->>Auth: No user found
        Auth->>Mongo: Create user
        Mongo-->>Auth: User document
    else Existing user
        Mongo-->>Auth: User document
    end
    Auth->>Redis: Store session with 7-day TTL
    Auth-->>UI: User data and HttpOnly session cookie
    UI->>UI: Set user state and close login modal
    UI-->>User: Render dashboard
```

For later protected requests, the browser sends the session cookie. The Gateway
looks up `session:<sessionId>` in Redis, rejects missing or expired sessions,
and adds the authenticated `userId` as an `x-user-id` header when proxying to
resume, interview, roadmap, or billing services. The Auth Service's coin
routes read the session cookie directly.

## 2. Resume upload and analysis

```mermaid
flowchart TD
    A["User selects a PDF resume"] --> B["POST /api/resume/upload"]
    B --> C["Gateway validates session"]
    C --> D["Gateway forwards x-user-id"]
    D --> E["Multer validates PDF and 20 MB limit"]
    E --> F["Write temporary file outside backend"]
    F --> G["Extract text from PDF"]
    G --> H["Resume Agent analyzes text with Groq"]
    H --> I["Parse structured JSON response"]
    I --> J{"Resume exists for this user?"}
    J -->|Yes| K["Update existing Resume document"]
    J -->|No| L["Create Resume document"]
    K --> M["Cache resume in Redis"]
    L --> M
    M --> N["Delete temporary PDF"]
    N --> O["Return analysis to frontend"]
```

The unique `Resume.userId` index enforces one saved resume per user. The
dashboard reads the Redis cache first and falls back to MongoDB.

## 3. Interview session

```mermaid
flowchart TD
    A["POST /api/interview/start"] --> B["Gateway validates session"]
    B --> C["Validate role and interview type"]
    C --> D["Interview graph: Interview Agent"]
    D --> E["Generate question list"]
    E --> F["Create Interview with in-progress status"]
    F --> G["Return current question (initial or next)"]
    G --> H["User submits answer"]
    H --> I["POST /api/interview/answer"]
    I --> J["Save answer on current question"]
    J --> K["Feedback Agent evaluates answer"]
    K --> L{"Last question?"}
    L -->|No| M["Increment currentQuestion and save"]
    M --> G
    L -->|Yes| N["Summary Agent creates final report"]
    N --> O["Save scores, summary, strengths, weaknesses, recommendations"]
    O --> P["Mark interview completed"]
    P --> Q["Invalidate interviews dashboard cache"]
```

Interview questions and their feedback are embedded in the interview document.
The dashboard endpoint can cache aggregated interview statistics and lists in
Redis for 10 minutes.

## 4. Personalized roadmap

```mermaid
flowchart TD
    A["POST /api/roadmap/generate"] --> B["Gateway validates session"]
    B --> C["Validate role and target package"]
    C --> D{"Use resume context?"}
    D -->|Yes| E["Include supplied resume analysis"]
    D -->|No| F["Generate without resume context"]
    E --> G["Roadmap graph: Roadmap Agent"]
    F --> G
    G --> H["Generate roadmap modules with Groq"]
    H --> I["Resource Agent requests documentation links"]
    I --> J["Search YouTube for each module"]
    J --> K["Attach article and video URLs"]
    K --> L["Create Roadmap document"]
    L --> M["Cache roadmap by ID"]
    L --> N["Invalidate user's roadmap-list cache"]
    M --> O["Return roadmap"]
```

Individual roadmaps and a user's roadmap list use separate Redis keys, each
with a one-hour TTL.

## 5. Payment and coin credit

```mermaid
sequenceDiagram
    actor User
    participant UI as Billing Page
    participant Gateway as API Gateway
    participant Billing as Billing Service
    participant Razorpay
    participant Auth as Auth Service
    participant Mongo as MongoDB
    participant Redis

    User->>UI: Choose a plan
    UI->>Gateway: POST /api/billing/create with planId
    Gateway->>Billing: Authenticated proxy request
    Billing->>Razorpay: Create order
    Razorpay-->>Billing: Order ID and amount
    Billing->>Mongo: Save Billing record as created
    Billing-->>UI: Return order
    UI->>Razorpay: Open checkout
    Razorpay-->>UI: Payment identifiers and signature
    UI->>Gateway: POST /api/billing/verify
    Gateway->>Billing: Authenticated proxy request
    Billing->>Billing: Verify HMAC signature
    Billing->>Mongo: Mark Billing record paid
    Billing-->>UI: Verification success
    UI->>Gateway: POST /api/auth/add-coins
    Gateway->>Auth: Proxy request with session cookie
    Auth->>Mongo: Increment User.interviewCoin
    Auth->>Redis: Refresh session coin balance
    Auth-->>UI: Updated coin balance
    UI-->>User: Update displayed balance
```

The current frontend performs coin crediting as a separate Auth Service request
after payment verification succeeds. The Billing Service verifies and records
the payment; it does not itself update `User.interviewCoin`.
