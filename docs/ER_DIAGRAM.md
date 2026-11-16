# CampusFix Database ER Diagram (Mermaid)

This diagram reflects the current Prisma schema (`backend/prisma/schema.prisma`) and the applied MySQL migrations. It is documentation-only and does **not** imply schema changes.

```mermaid
erDiagram
    users ||--o{ issues : "reports (reported_by_id)"
    users ||--o{ issues : "assigned staff (assigned_staff_id)"
    users ||--o{ issue_comments : "authors"
    users ||--o{ issue_status_history : "actors"
    users ||--o{ staff_assignments : "staff assigned (staff_id)"
    users ||--o{ staff_assignments : "assigned by (assigned_by_id)"
    teams ||--o{ users : "members (team_id)"
    teams ||--o{ issues : "assigned team (assigned_team_id)"
    teams ||--o{ staff_assignments : "team assignments"
    issues ||--o{ issue_status_history : "events/history"
    issues ||--o{ issue_comments : "comments"
    issues ||--o{ staff_assignments : "assignment records"

    users {
        char(36) id PK
        varchar usn UK "nullable, students"
        varchar email UK "nullable, staff/admin"
        varchar password_hash
        varchar full_name "nullable"
        enum role "STUDENT|STAFF|ADMIN"
        char(36) team_id FK "nullable"
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    teams {
        char(36) id PK
        varchar name UK
        varchar short_name UK
        int capacity
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    issues {
        char(36) id PK
        int ticket_number UK "auto-increment, exposed as CF-<n>"
        varchar title
        text description
        enum category "ELECTRICAL|PLUMBING|FURNITURE|CLEANLINESS|IT_NETWORK|OTHER"
        enum priority "LOW|MEDIUM|HIGH|URGENT"
        enum status "OPEN|IN_PROGRESS|RESOLVED"
        varchar building
        varchar room_number "nullable"
        varchar image_path "nullable"
        char(36) reported_by_id FK
        char(36) assigned_team_id FK "nullable"
        char(36) assigned_staff_id FK "nullable"
        datetime due_at "nullable"
        datetime resolved_at "nullable"
        datetime created_at
        datetime updated_at
    }

    issue_status_history {
        char(36) id PK
        char(36) issue_id FK
        char(36) actor_id FK "nullable"
        enum type "REPORTED|ASSIGNED|STATUS_CHANGED|PRIORITY_CHANGED|COMMENTED|REOPENED"
        enum from_status "nullable"
        enum to_status "nullable"
        enum from_priority "nullable"
        enum to_priority "nullable"
        text note "nullable"
        datetime created_at
    }

    issue_comments {
        char(36) id PK
        char(36) issue_id FK
        char(36) author_id FK
        text body
        boolean is_internal "staff/admin only when true"
        datetime created_at
        datetime updated_at
    }

    staff_assignments {
        char(36) id PK
        char(36) issue_id FK
        char(36) staff_id FK "nullable"
        char(36) team_id FK
        char(36) assigned_by_id FK
        datetime assigned_at
        datetime unassigned_at "nullable, null = active"
        text note "nullable"
    }
```

## Notes
- **`users`**: students authenticate with `usn` (unique, nullable); staff/admin authenticate with `email` (unique, nullable). Passwords are stored as bcrypt hashes (`password_hash`), never plaintext.
- **`issues`**: `ticket_number` is sequential and presented to users as a tracking code like `CF-1042`. Status lifecycle is `OPEN` / `IN_PROGRESS` / `RESOLVED` with transitions/history tracked in `issue_status_history`.
- **`issue_status_history`**: immutable audit/event log for report, assignment, status/priority changes, comments, and reopen events.
- **`issue_comments`**: `is_internal = true` notes are restricted to staff/admin visibility by backend logic.
- **`staff_assignments`**: assignment history; `unassigned_at IS NULL` represents the active assignment. MySQL enforces single-active-assignment behavior in application/transaction logic (row lock + close previous active assignment) because partial unique indexes are not available.
- **`teams`**: maintenance teams (e.g. Electrician, Plumber, Technical Staff) with unique `name` and `short_name`; users/staff can be associated via `users.team_id`.