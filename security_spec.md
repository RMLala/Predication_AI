# Security Specification — Chaire

## 1. Data Invariants
- Every user document under `/users/{userId}` is accessible only when `request.auth != null && request.auth.uid == userId`.
- All write operations require `request.auth.token.email_verified == true`.
- Admin privileges (`isAdmin()`) strictly require BOTH `request.auth.token.email_verified == true` AND `request.auth.token.email == 'lalainaadclick@gmail.com'`.
- `ownerId` is immutable after creation and must match both `request.auth.uid` and the path `{userId}`.
- `createdAt` must equal `request.time` on creation and remain immutable on update.
- `updatedAt` must equal `request.time` on both creation and update.
- No shadow/unknown fields are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
- Document IDs must match `^[a-zA-Z0-9_\-]+$` (max 128 chars) on single-document operations.
- Each account may start **at most one** `trial_7d` license: `startedAt == request.time`, `expiresAt` strictly within `request.time + 7d (+/- 5 min)`, `keyUsed == ''`, and non-admins can never delete `/licenses/{userId}`.
- Paid licenses (`monthly` = 30d, `annual` = 365d, `lifetime` = `expiresAt == null`) can only be created/upgraded by a non-admin atomically in a batch alongside marking a matching `available` key in `/licenseKeys/{keyCode}` as `redeemed` (`getAfter` + `existsAfter` verification).
- `/licenseKeys` forbids `list` for non-admins (prevents key enumeration/brute-force), allows `get` of an exact ID by verified users, and reserves `create` and `delete` to `isAdmin()`.
- `/licenses` forbids `list` for non-admins (isolates user license info to owner and admin).

## 2. Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Cross-tenant read on `/users/otherUid/sermons/s1` or `/licenses/otherUid`.
2. Unauthenticated `list` on `/users/userA/sermons`, `/licenses`, or `/licenseKeys`.
3. Non-admin `list` on `/licenseKeys` or `/licenses`.
4. Non-admin creating `trial_7d` with forged `expiresAt` 365 days in the future.
5. Non-admin resetting or deleting their expired `trial_7d` license to start a second trial.
6. Non-admin creating `lifetime` or `annual` license without a valid available `licenseKeys` doc in the same atomic batch.
7. Non-admin redeeming a `monthly` key while claiming `plan: "lifetime"` or `expiresAt: null`.
8. Non-admin attempting to reuse an already `redeemed` or `revoked` key.
9. Non-admin creating or deleting a document in `/licenseKeys`.
10. Admin spoofing with `email_verified: false`.
11. Creating a sermon with shadow field `isAdmin: true` or oversized `title`.
12. Creating a note with non-string element or more than 8 tags.
