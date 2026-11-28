# Shopiversity Security Specification

## 1. Data Invariants
1. Every waitlist registration must correspond atomically to a non-PII uniqueness lock in `/waitlist_phones/{phoneHash}` where `phoneHash` is the 64-character SHA-256 hex digest of the normalized E.164 WhatsApp number.
2. Waitlist registrations are immutable (`allow update: if false`) so public callers cannot overwrite or tamper with existing registrations.
3. All PII fields (`fullName`, `schoolName`, `whatsappNumber`, `suggestedFeatures`) in `/waitlist_registrations` are readable (`get`, `list`) and deletable exclusively by verified Shopiversity administrators (`isAdmin()`).
4. List enumeration on `/waitlist_phones` is strictly forbidden (`allow list: if false`).
5. Every timestamp (`createdAt`) must equal `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Shadow Field Injection**: Create `waitlist_registrations/{hash}` with extra `isAdmin: true` field -> Denied (`hasOnly` check).
2. **Oversized String Exhaustion**: Create `waitlist_registrations/{hash}` with 50,000-char `suggestedFeatures` -> Denied (`size() <= 2000`).
3. **Invalid Phone Format**: Create `waitlist_registrations/{hash}` with `whatsappNumber: "080123"` (missing `+` E.164 format) -> Denied (`matches('^\\+[1-9][0-9]{7,14}$')`).
4. **Invalid User Type**: Create `waitlist_registrations/{hash}` with `userType: "Admin"` -> Denied (`in ['Buyer', 'Seller/Vendor', 'Both Buyer and Seller']`).
5. **Orphan Registration Without Lock**: Create `waitlist_registrations/{hash}` without batched `waitlist_phones/{hash}` -> Denied (`existsAfter`).
6. **Orphan Lock Without Registration**: Create `waitlist_phones/{hash}` without batched `waitlist_registrations/{hash}` -> Denied (`existsAfter`).
7. **Timestamp Forgery**: Create with client-supplied past `createdAt` -> Denied (`createdAt == request.time`).
8. **ID Poisoning**: Create with 300-char `registrationId` or path traversal characters -> Denied (`isValidId` + `^[a-f0-9]{64}$`).
9. **Public PII Read / List**: Unauthenticated or non-admin `get` or `list` on `/waitlist_registrations` -> Denied (`isAdmin()`).
10. **Lock Enumeration**: Public `list` on `/waitlist_phones` -> Denied (`allow list: if false`).
11. **Unverified Admin Email Spoof**: Request with `email == 'fashinaayomide2005@gmail.com'` and `email_verified == false` -> Denied (`email_verified == true`).
12. **Registration Overwrite**: Attempt `update` on existing `waitlist_registrations/{hash}` -> Denied (`allow update: if false`).
