# HivePilot Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every workspace record (`users`, `categories`, `socialProfiles`, `posts`, `scheduleSlots`, `agentRuns`) belongs strictly to `request.auth.uid` (`uid` on `/users/{userId}`, `ownerId` on all workspace collections).
2. **Email Verification Gate**: Every authenticated write requires `request.auth.token.email_verified == true`.
3. **Referential Integrity**: A `SocialPost` or `ScheduleSlot` cannot be created or reassigned without referencing an existing `ContentCategory` owned by the same user (`get(/databases/$(database)/documents/categories/$(categoryId)).data.ownerId == request.auth.uid`).
4. **Immutable Ownership & Temporal Integrity**: `ownerId`/`uid` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Terminal State Lock**: Once an `AgentRun` reaches `status == 'completed'` or `'failed'`, no further updates are permitted.
6. **PII Isolation**: `/users/{userId}` stores `email` and workspace settings and forbids `list` queries while restricting `get`, `create`, `update`, and `delete` strictly to the owning `userId`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Read/Write**: Reading or writing `/posts/{postId}` with `request.auth == null`.
2. **Unverified Email Spoof**: Writing `/users/{uid}` when `request.auth.token.email_verified == false`.
3. **Cross-Tenant Ownership Spoof**: Creating `/categories/{id}` with `ownerId: "victim_uid"` while signed in as `"attacker_uid"`.
4. **Shadow Field Injection (Create)**: Creating `/posts/{id}` with an extra undocumented `"isFeaturedAdmin": true` key.
5. **Shadow Field Injection (Update)**: Updating `/posts/{id}` `status` while smuggling `"ownerId": "attacker_uid"` or `"extra": 1`.
6. **Orphaned Post Creation**: Creating `/posts/{id}` pointing to a non-existent `categoryId: "missing_cat"`.
7. **Cross-Tenant Category Hijack**: Creating `/posts/{id}` pointing to a `categoryId` owned by another user.
8. **Path ID Poisoning**: Creating `/categories/invalid$id!with/spaces` or a >128 char document ID.
9. **Denial-of-Wallet Payload Exhaustion**: Submitting a 10,000-character `baseContent` string or 50-element `hashtags` array.
10. **Client Timestamp Forgery**: Creating `/posts/{id}` with a client-forged past `createdAt` timestamp instead of `serverTimestamp()`.
11. **User Enumeration Scrape**: Calling `list` on `/users` to dump emails and brand profiles.
12. **Terminal Agent Run Tampering**: Updating `/agentRuns/{id}` after its `status` is already `'completed'`.
