# Maalto Firebase Security Specification

## 1. Core Data Invariants & Zero-Trust Policies
1. **100% Free Donation Model**: Items MUST NOT have any fields for `price`, `currency`, `cost`, `fee`, or `payment`. Any payload attempting to introduce pricing or financial transaction keys is strictly rejected. Economic impact estimates live solely in centrally configured admin `impact_config` averages.
2. **Private Profile & PII Isolation**: Mobile phone numbers, home addresses, notification preferences, privacy settings, and personal goals live in `/user_private/{userId}` and are strictly readable/writable only by the owning user (`request.auth.uid == userId`) or an authorized admin. Phone numbers are never publicly exposed on listings or public profile queries.
3. **Item Ownership & Lifecycle**: `donorId` MUST be set on item creation and cannot be changed on update. Item statuses support `available`, `pending`, `reserved`, `given`, `inactive`, `expired`, and `rejected`.
4. **Request Integrity & Transitions**: `requesterId` MUST match `request.auth.uid` on claim creation. Status transitions cover `pending`, `accepted`, `declined`, `rejected`, `cancelled`, and `completed`.
5. **User-Scoped Activity Collections**: `/saved_items/{savedId}` and `/recently_viewed/{viewId}` are strictly private to their owner (`userId == request.auth.uid`).
6. **Reports & Support Confidentiality**: `/reports/{reportId}` and `/support_tickets/{ticketId}` can only be read by their creator or an admin. Only admins can set administrative responses, resolutions, or moderation states.
7. **Environmental Logs & Impact Verification**: Users can submit their own `/environmental_logs/{logId}` in `pending_verification` status; only admins can mark contributions `verified` or `rejected` or modify `/impact_config/{configId}`.

## 2. Security Invariants Verified in Rules
1. Price injection rejection on `/items/{itemId}`.
2. Donor / requester identity integrity (`request.auth.uid`).
3. Strict ID format validation (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on all single-doc reads/writes.
4. Bounded string lengths and bounded arrays (`images.size() <= 10`, `messages.size() <= 100`).
5. Privilege escalation protection: non-admins cannot set `verified` status on environmental logs, write `impact_config`, or alter admin review fields on reports.
6. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`).
