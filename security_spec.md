# Security Specification — Đám Cưới Tụi Mình

## 1. Data Invariants
1. All writes and reads require an authenticated Google user with `request.auth.token.email_verified == true`.
2. A `WeddingPlan` (`/plans/{planId}`) can only be created by its `ownerUid == request.auth.uid` (or bootstrapped owner `minhquantyt1108@gmail.com`) with `createdAt == request.time` and `updatedAt == request.time`. `ownerUid`, `ownerEmail`, and `createdAt` are immutable.
3. Only the plan owner (or bootstrapped admin) or an existing member in `/plans/{planId}/members/{request.auth.uid}` can read or update `/plans/{planId}` and `/plans/{planId}/boards/{boardId}` (`budget` or `checklist`).
4. Collaborators can only join `/plans/{planId}/members/{uid}` by presenting an active `ShareToken` from `/plans/{planId}/shareTokens/{tokenUsed}` (`active == true`), OR an active `EmailInvite` from `/plans/{planId}/emailInvites/{tokenUsed}` where `active == true` and `email == request.auth.token.email.lower()`.
5. Only the plan owner can create, update, revoke, or delete `shareTokens` and `emailInvites`, and only the plan owner can list or remove other `members`. A signed-in user can only `get`/`list` `emailInvites` matching their own verified `request.auth.token.email`.
6. Collection `list` queries on `plans` and `boards` are denied (`allow list: if false`); `list` on `members`, `shareTokens`, and `emailInvites` strictly validates `resource.data` against `request.auth` without `get()` or `exists()`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/plans/damcuoi-quan-vy`.
2. Authenticated user with `email_verified: false` attempting to create `/plans/damcuoi-quan-vy`.
3. Non-member signed-in user attempting to `get` `/plans/damcuoi-quan-vy`.
4. Non-member signed-in user attempting to `list` `/plans` or `/plans/damcuoi-quan-vy/boards`.
5. Attacker creating `/plans/damcuoi-quan-vy` with spoofed `ownerUid` != `request.auth.uid`.
6. Attacker creating `/plans/damcuoi-quan-vy` with shadow field `isAdmin: true`.
7. Collaborator updating `/plans/damcuoi-quan-vy` to mutate `ownerUid` or `createdAt`.
8. Attacker joining `/plans/damcuoi-quan-vy/members/{uid}` with a non-existent, inactive, or another user's `emailInvites` / `shareTokens` ID.
9. Attacker joining `/plans/damcuoi-quan-vy/members/{uid}` with `role: 'owner'`.
10. Attacker writing `boards/budget` with `items.size() > 300` or invalid `items[0]` type.
11. Collaborator attempting to create, revoke, or list another user's `/plans/damcuoi-quan-vy/shareTokens/{tokenId}` or `/plans/damcuoi-quan-vy/emailInvites/{inviteId}`.
12. Attacker passing oversized/invalid path ID (`> 128` chars or special characters) on single-doc paths.
