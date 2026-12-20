# MCC Karutola Firestore Security Specification

## 1. Data Invariants
1. Every tournament subcollection document (`teams`, `matches`, `balls`, `highlights`) must reference the exact `tournamentId` in its path and match `isPublic == true` for spectator reads.
2. No personally identifiable information (emails, phones, addresses) is stored in any tournament collection.
3. Only authenticated, email-verified users (`request.auth != null && request.auth.token.email_verified == true`) can create documents, and only the document owner (`ownerId == request.auth.uid`) or the bootstrapped admin (`sangambohare@gmail.com` with verified email) can update or delete documents.
4. Immutable ownership and temporal fields (`ownerId`, `tournamentId`, `createdAt`) cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Once a match reaches terminal status `completed`, updates are blocked except by admin override.
6. Every document ID passes `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars), and every string/list enforces strict `.size()` caps.

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Team Create**: `{ name: "Rogue XI", ... }` with `request.auth == null`.
2. **Unverified Email Spoof**: Admin email `sangambohare@gmail.com` with `email_verified: false`.
3. **Owner Spoofing**: Valid user `uid-A` creating a team with `ownerId: "uid-B"`.
4. **Shadow Ghost Field**: Creating a team with an extra undeclared field `{ isVerified: true }`.
5. **ID Poisoning**: Creating a team at `teams/invalid$$id!or-1500-chars...`.
6. **Client Timestamp Forgery**: Creating a match with `createdAt` set to a past timestamp instead of `request.time`.
7. **Oversized Array Exhaustion**: Submitting a team with `playerNames` containing 50 entries (cap is 15).
8. **Cross-Owner Match Update**: User `uid-B` attempting to update a match owned by `uid-A`.
9. **Terminal State Bypass**: Non-admin attempting to modify a match whose `status` is already `completed`.
10. **Orphaned Ball Event**: Creating a ball document referencing a non-existent `matchId`.
11. **Value Poisoning on Update**: Updating `resultText` to a boolean or 500-char string instead of `string <= 140`.
12. **Blanket Unscoped List Query**: Listing `matches` without `where('isPublic', '==', true)` and `where('tournamentId', '==', tournamentId)`.
