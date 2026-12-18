# Clario Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated owner whose `request.auth.uid == userId`. Listing `/users` is strictly denied to prevent PII enumeration.
2. A `Doubt` at `/users/{userId}/doubts/{doubtId}` belongs exclusively to `userId`. Both the path `userId` and `data.ownerId` must equal `request.auth.uid`, and `data.id` must equal `doubtId`.
3. `createdAt` and `ownerId` and `uid` and `id` are immutable once created. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
4. All strings and arrays have strict size limits (`title <= 160`, `originalCode <= 32000`, `messages <= 60`) to prevent resource exhaustion.
5. No shadow/ghost fields may be written on either create (`hasOnly`) or update (`affectedKeys().hasOnly(...)`).

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Unauthenticated write to `/users/userA/doubts/doubt1`.
3. Authenticated `userB` attempting `get` on `/users/userA`.
4. Authenticated `userB` attempting `list` on `/users/userA/doubts`.
5. Authenticated `userA` attempting `list` on `/users` collection.
6. Authenticated `userA` creating a doubt with `ownerId: "userB"` (identity spoofing).
7. Authenticated `userA` creating a doubt with an extra shadow field `{ isAdmin: true }`.
8. Authenticated `userA` creating a doubt with a spoofed past `createdAt` timestamp (`createdAt != request.time`).
9. Authenticated `userA` creating a doubt with an invalid path ID containing slashes or >128 chars.
10. Authenticated `userA` updating a doubt's `ownerId` or `createdAt` field.
11. Authenticated `userA` updating a doubt with an oversized `messages` array (> 60 items).
12. Authenticated `userA` updating a doubt's `originalCode` after creation (only `messages`, `title`, `result`, and `updatedAt` are mutable in defined actions).
