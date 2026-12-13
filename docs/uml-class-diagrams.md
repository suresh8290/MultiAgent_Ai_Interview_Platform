# UML Class Diagrams

These diagrams present two views: the persisted domain models and the
application/service layer. The source uses Mongoose schemas and
module-level Express controller functions, not JavaScript `class` declarations;
the controller classes below are conceptual UML representations of those
modules.

## Domain model

```mermaid
classDiagram
    direction LR

    class User {
        +ObjectId _id
        +String firebaseUid
        +String name
        +String email
        +Number interviewCoin
        +Date createdAt
        +Date updatedAt
    }

    class Resume {
        +ObjectId _id
        +ObjectId userId
        +String extractedText
        +Number score
        +String summary
        +String suggestedRole
        +StringArray skills
        +StringArray recommendations
    }

    class Interview {
        +ObjectId _id
        +ObjectId userId
        +String type
        +String role
        +Boolean useResume
        +Number currentQuestion
        +Number overallScore
        +String status
        +String summary
    }

    class InterviewQuestion {
        +String question
        +String userAnswer
        +String difficulty
        +Number timer
    }

    class InterviewFeedback {
        +Number score
        +Number correctness
        +Number clarity
        +Number relevance
        +Number detail
        +Number efficiency
        +Number communication
        +Number problemSolving
        +Number creativity
        +String feedback
        +StringArray improvements
    }

    class Roadmap {
        +ObjectId _id
        +ObjectId userId
        +String title
        +String targetPackage
        +String duration
        +String level
    }

    class RoadmapModule {
        +String title
        +String duration
        +String difficulty
        +String description
        +String youtube
        +String article
    }

    class Billing {
        +ObjectId _id
        +ObjectId userId
        +Number amount
        +Number interviewCoins
        +String razorpayOrderId
        +String razorpayPaymentId
        +String razorpaySignature
        +String status
    }

    User "1" --> "0..1" Resume : userId
    User "1" --> "0..*" Interview : userId
    Interview "1" *-- "0..*" InterviewQuestion : questions
    InterviewQuestion "1" *-- "1" InterviewFeedback : feedback
    User "1" --> "0..*" Roadmap : userId
    Roadmap "1" *-- "0..*" RoadmapModule : modules
    User "1" --> "0..*" Billing : userId
```

The `userId` associations express ownership in application logic. MongoDB does
not enforce foreign keys. A resume's `userId` is unique; interviews, roadmaps,
and billing records can have multiple documents per user. Question,
feedback, and roadmap-module objects are embedded subdocuments.

## Service and integration view

```mermaid
classDiagram
    direction TB

    class ApiGateway {
        +isAuth(request)
        +proxyWithHeaders(request)
        +getCurrentUser(request)
    }

    class AuthController {
        +GoogleAuth(request, response)
        +logOut(request, response)
        +useCoins(request, response)
        +addCoins(request, response)
    }

    class ResumeController {
        +uploadResume(request, response)
        +getResume(request, response)
    }

    class InterviewController {
        +startInterview(request, response)
        +submitAnswer(request, response)
        +getInterview(request, response)
        +getAllInterviews(request, response)
    }

    class RoadmapController {
        +generateRoadmap(request, response)
        +getAllRoadmap(request, response)
        +getRoadmapbyId(request, response)
    }

    class BillingController {
        +createOrder(request, response)
        +verifyPayment(request, response)
    }

    class FirebaseAdmin {
        +verifyIdToken(token)
    }

    class Redis {
        +get(key)
        +set(key, value, expiry)
        +del(key)
    }

    class ResumeAgent {
        +analyzeResume(text)
    }

    class InterviewGraph {
        +generateQuestions(state)
        +evaluateAnswer(state)
        +summarizeInterview(state)
    }

    class RoadmapGraph {
        +generateRoadmap(state)
        +addLearningResources(state)
    }

    class RazorpayClient {
        +createOrder(options)
    }

    class BillingPage {
        +handlePurchase(plan)
        +verifyPayment(payment)
        +creditCoins(amount)
    }

    ApiGateway --> AuthController : proxies auth routes
    ApiGateway --> ResumeController : authenticates and proxies
    ApiGateway --> InterviewController : authenticates and proxies
    ApiGateway --> RoadmapController : authenticates and proxies
    ApiGateway --> BillingController : authenticates and proxies

    AuthController --> FirebaseAdmin : verifies Firebase ID token
    AuthController --> User : find or create
    AuthController --> Redis : sessions and coin balance

    ResumeController --> Resume : save and load
    ResumeController --> ResumeAgent : analyze extracted text
    ResumeController --> Redis : resume cache

    InterviewController --> Interview : save and load
    InterviewController --> InterviewGraph : invoke graph
    InterviewController --> Redis : dashboard cache

    RoadmapController --> Roadmap : save and load
    RoadmapController --> RoadmapGraph : invoke graph
    RoadmapController --> Redis : roadmap caches

    BillingController --> Billing : save payment record
    BillingController --> RazorpayClient : create order
    BillingPage --> ApiGateway : create, verify, then credit coins
```

`BillingPage` represents the frontend module that orchestrates the payment
steps. Coin crediting is a separate call to the Auth Service after payment
verification; it is not performed by the Billing Service's `verifyPayment`
controller.
