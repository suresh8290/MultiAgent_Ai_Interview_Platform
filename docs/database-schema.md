# Database Schema and ER Diagram

This document describes the Mongoose models currently used by the services and
the Redis data used for sessions and caching. The schemas are based on the
source models:

- [User](../backend/services/auth/models/user.model.js)
- [Resume](../backend/services/resume/models/resume.model.js)
- [Interview](../backend/services/interview/models/interview.model.js)
- [Roadmap](../backend/services/roadmap/models/roadmap.model.js)
- [Billing](../backend/services/billing/models/billing.model.js)

## Persistence overview

MongoDB stores durable user, resume, interview, roadmap, and billing documents.
Each service connects using its own `MONGODB_URL`; the deployment may point
these URLs at one database or at separate databases.

Redis stores expiring authentication sessions and service-specific caches. It
is not a second source of durable application records.

## ER diagram

The diagram shows logical ownership by `userId`. MongoDB does not enforce
foreign-key constraints. `Roadmap` and `Billing` declare Mongoose `ref: "User"`
metadata; `Resume` and `Interview` store a user ObjectId without a Mongoose
`ref`.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        String firebaseUid UK
        String name
        String email UK
        Number interviewCoin
        Date createdAt
        Date updatedAt
    }

    RESUMES {
        ObjectId _id PK
        ObjectId userId UK
        String extractedText
        Number score
        String summary
        String name
        String email
        String phone
        StringArray education
        StringArray skills
        StringArray projects
        StringArray experience
        StringArray strengths
        StringArray weaknesses
        StringArray missingSkills
        String suggestedRole
        StringArray recommendations
        Date createdAt
        Date updatedAt
    }

    INTERVIEWS {
        ObjectId _id PK
        ObjectId userId
        String type
        String role
        Boolean useResume
        Number currentQuestion
        EmbeddedList questions
        Number overallScore
        StringArray strengths
        StringArray weaknesses
        StringArray recommendations
        String summary
        String status
        Date createdAt
        Date updatedAt
    }

    INTERVIEW_QUESTIONS {
        String question
        String userAnswer
        String difficulty
        Number timer
        Embedded feedback
    }

    INTERVIEW_FEEDBACK {
        Number score
        Number correctness
        Number clarity
        Number relevance
        Number detail
        Number efficiency
        Number communication
        Number problemSolving
        Number creativity
        String feedback
        StringArray improvements
    }

    ROADMAPS {
        ObjectId _id PK
        ObjectId userId
        String title
        String targetPackage
        String duration
        String level
        EmbeddedList modules
        Date createdAt
        Date updatedAt
    }

    ROADMAP_MODULES {
        String title
        String duration
        String difficulty
        String description
        String youtube
        String article
    }

    BILLINGS {
        ObjectId _id PK
        ObjectId userId
        Number amount
        Number interviewCoins
        String razorpayOrderId
        String razorpayPaymentId
        String razorpaySignature
        String status
        Date createdAt
        Date updatedAt
    }

    USERS ||--o| RESUMES : owns
    USERS ||--o{ INTERVIEWS : owns
    INTERVIEWS ||--o{ INTERVIEW_QUESTIONS : embeds
    INTERVIEW_QUESTIONS ||--|| INTERVIEW_FEEDBACK : embeds
    USERS ||--o{ ROADMAPS : owns
    ROADMAPS ||--o{ ROADMAP_MODULES : embeds
    USERS ||--o{ BILLINGS : owns
```

`INTERVIEW_QUESTIONS`, `INTERVIEW_FEEDBACK`, and `ROADMAP_MODULES` are
embedded subdocuments, not separate MongoDB collections. Their schemas disable
subdocument `_id` values.

## Collections and fields

Mongoose derives the collection names below from the model names.

### `users`

Defined by the Auth Service's `User` model.

| Field | Type | Constraints / default |
|---|---|---|
| `firebaseUid` | String | Required, unique |
| `name` | String | Required |
| `email` | String | Required, unique |
| `interviewCoin` | Number | Defaults to `150` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Firebase supplies the stable identity in `firebaseUid`. The User document's
MongoDB `_id` is the identifier used as `userId` by the other services.

### `resumes`

Defined by the Resume Service's `Resume` model. A unique index on `userId`
allows at most one saved resume per user.

| Field | Type | Constraints / default |
|---|---|---|
| `userId` | ObjectId | Required, unique, indexed |
| `extractedText` | String | Required |
| `score` | Number | Defaults to `0` |
| `summary`, `name`, `email`, `phone`, `suggestedRole` | String | Defaults to `""` |
| `education`, `skills`, `projects`, `experience` | String array | Defaults to `[]` |
| `strengths`, `weaknesses`, `missingSkills`, `recommendations` | String array | Defaults to `[]` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### `interviews`

Defined by the Interview Service's `Interview` model. Questions and feedback
are embedded in each interview document.

| Field | Type | Constraints / default |
|---|---|---|
| `userId` | ObjectId | Required, indexed |
| `type` | String | Required; `HR` or `Technical` |
| `role` | String | Required |
| `useResume` | Boolean | Defaults to `false` |
| `currentQuestion` | Number | Defaults to `0` |
| `questions` | Question array | Defaults to `[]` |
| `overallScore` | Number | Defaults to `0` |
| `strengths`, `weaknesses`, `recommendations` | String arrays | Defaults to `[]` |
| `summary` | String | Defaults to `""` |
| `status` | String | `in-progress` or `completed`; defaults to `in-progress` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Each question contains a required `question`, `userAnswer` (default `""`),
`difficulty` (`easy`, `medium`, or `hard`; default `easy`), `timer` (default
`60`), and an embedded feedback object. Feedback has numeric score dimensions
for correctness, clarity, relevance, detail, efficiency, communication,
problem-solving, and creativity, plus text feedback and an `improvements`
string array.

### `roadmaps`

Defined by the Roadmap Service's `Roadmap` model. Each roadmap embeds its
learning modules.

| Field | Type | Constraints / default |
|---|---|---|
| `userId` | ObjectId | Required, indexed; declares `ref: "User"` |
| `title`, `targetPackage`, `duration` | String | Required |
| `level` | String | Required; `Beginner`, `Intermediate`, or `Advanced` |
| `modules` | Module array | Defaults to `[]` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Each module requires `title`, `duration`, `difficulty` (`Easy`, `Medium`, or
`Hard`), and `description`; `youtube` and `article` default to empty strings.

### `billings`

Defined by the Billing Service's `Billing` model.

| Field | Type | Constraints / default |
|---|---|---|
| `userId` | ObjectId | Required; declares `ref: "User"` |
| `amount` | Number | Required |
| `interviewCoins` | Number | Required |
| `razorpayOrderId` | String | Optional |
| `razorpayPaymentId` | String | Optional |
| `razorpaySignature` | String | Optional |
| `status` | String | `created`, `paid`, or `failed`; defaults to `created` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

## Redis keys

| Key pattern | Stored value | Expiration |
|---|---|---|
| `session:<sessionId>` | User ID, name, email, and coin balance | 7 days |
| `resume:<userId>` | Serialized resume document | No expiry set by the current code |
| `interviews:<userId>` | Interview dashboard summary and interview list | 10 minutes |
| `roadmap:<roadmapId>` | Serialized roadmap document | 1 hour |
| `userRoadmaps:<userId>` | Serialized list of the user's roadmaps | 1 hour |

Session and cache keys are invalidated or refreshed by their respective
service controllers. Redis values do not create MongoDB relationships.
