# Security Specification — Freshers' Party 2026 Registration Backend

## 1. Data Invariants

1. **Zero Public PII Access**: Unauthenticated visitors and non-admin signed-in users can never `get` or `list` any document in `/registrations/{registrationId}` or `/settings/sheetsConfig`.
2. **Server-Enforced Timestamps**: Every created `/registrations/{registrationId}` and updated `/counters/{activityId}` MUST set `submittedAt == request.time` / `updatedAt == request.time`. Client-forged timestamps are rejected server-side.
3. **Immutable Public Submissions**: Public students can only `create` a registration. They can never `update` or `delete` any registration document.
4. **Atomic Counter-to-ID Integrity**: A registration document ID (`FP26-SIN-0001`, `FP26-DAN-0001`, `FP26-ACT-0001`) MUST exactly equal the formatted next sequence number reserved atomically on `/counters/{activityId}` in the same transaction (`getAfter` + `existsAfter`). Arbitrary client-chosen IDs or standalone counter increments without a valid registration are rejected.
5. **Strict Schema & Size Boundaries**: Every registration must contain the exact 18 allowlisted keys (`hasAll` + `hasOnly`), bounded string lengths, valid mobile & email regexes, bounded `teamMembers` (`<= 25`), and canonical `participantCount` (`1` for solo; `2..teamMembers.size() + 1` for group).
6. **Zero Self-Service Admin Creation**: Public users and non-admin signed-in accounts can never create, update, or delete `/admins/{uid}`. Initial admin UID provisioning happens through Firebase Console, and verified admin access requires `email_verified == true`.
7. **Default Deny**: Any unmatched path is denied (`match /{document=**} { allow read, write: if false; }`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Public Read PII Attempt**: Unauthenticated `get(/registrations/FP26-SIN-0001)` or `list(/registrations)`.
2. **Non-Admin Authenticated Read**: Verified Google user (non-admin) attempting `list(/registrations)` or `get(/settings/sheetsConfig)`.
3. **Unverified Admin Email Spoof**: Signed-in token with `email == 'pradiptanayak637@gmail.com'` but `email_verified == false` attempting `list(/registrations)`.
4. **Self-Assigned Admin Escalation**: Authenticated non-admin attempting `create(/admins/<own_uid>, { role: 'admin', ... })`.
5. **Shadow / Ghost Field Injection**: Registration create payload containing all 18 valid keys plus an extra key `isApproved: true`.
6. **Forged Timestamp Attack**: Registration create payload sending a past/future timestamp instead of `request.time`.
7. **Arbitrary Client-Chosen Registration ID**: Creating `/registrations/FP26-SIN-9999` without atomically incrementing `/counters/singing` to `9999` (or jumping counter by `+2`).
8. **Orphan Counter Tampering**: Incrementing `/counters/singing` by `+1` without creating `/registrations/FP26-SIN-000N` in the same transaction.
9. **Overwrite / Update Registration Attack**: Public or non-admin attempting `update(/registrations/FP26-SIN-0001, { songName: 'Hacked' })` or `delete`.
10. **Oversized Payload / Denial-of-Wallet**: Sending a 50KB `performanceDescription` (`> 1000` chars) or `teamMembers` array with 30 entries (`> 25`).
11. **Malformed Contact / Email**: Registration create with invalid email (`not-an-email`) or short phone (`123`).
12. **Double-Counted / Invalid Headcount**: Solo registration claiming `participantCount: 5`, or Group registration with `teamName: ""` or `teamMembers: []`.
13. **Public Feedback Read / Listing Attempt**: Unauthenticated or non-admin user attempting `get(/utkarsh_feedback/{id})` or `list(/utkarsh_feedback)` to scrape visitor names or comments.
14. **Feedback Rating Out-of-Range / Wrong Type**: Creating `/utkarsh_feedback/{id}` with `overallRating: 0`, `overallRating: 6`, `overallRating: 4.5`, or `overallRating: "5"`.
15. **Feedback Shadow Field or Mismatched Category Map**: Creating `/utkarsh_feedback/{id}` with extra top-level keys (e.g., `isFeatured: true`), extra keys inside `categoryRatings`, or non-null `activities`/`eventOrganisation` when `feedbackType == 'website'` (or non-null `websiteDesign` when `feedbackType == 'event'`).
16. **Feedback Oversized Strings / Forged Timestamp / Mutation**: Creating feedback with `comment.size() > 1000`, `name.size() > 80`, client-forged `createdAt != request.time`, or attempting `update`/`delete` on `/utkarsh_feedback/{id}`.

## 3. Known Free-Tier Operational Limitations

- Public registration and feedback submission run directly from client browsers against Firestore Spark free tier without a paid Cloud Functions / backend proxy.
- Firestore Security Rules enforce schema validity, server timestamps, atomic ID consistency, and read/delete privacy, **but do not provide server-side IP rate limiting, CAPTCHA, or automated spam/bot defence**.
- The 5-minute browser cooldown on the Feedback form uses `localStorage` purely as a lightweight client-side convenience to reduce accidental repeat submissions; clearing browser storage or switching browsers bypasses it.
- Usage remains subject to standard Firebase and Google API quota limits.
