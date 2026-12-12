# Security Specification: 4th Floor Construction Ledger

## 1. Data Invariants
1. Every `/projects/{projectId}` document must have an `ownerId` equal to `request.auth.uid` of a verified user (`email_verified == true`), and `ownerId` is immutable after creation.
2. Every subcollection record (`expenses`, `materials`, `workers`, `vendors`, `funds`) under `/projects/{projectId}` must belong to an existing parent project owned by `request.auth.uid` (verified via Master Gate `get()` on `get`/`create`/`update`/`delete`), and carry matching immutable `projectId` and `ownerId`.
3. No unauthenticated or unverified-email user can read, list, create, update, or delete any document.
4. `list` queries on `/projects` and all subcollections must explicitly enforce `resource.data.ownerId == request.auth.uid` (no blanket `allow list: if isSignedIn();`).
5. All string fields enforce explicit `.size()` bounds; all IDs match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.
6. All `createdAt` and `updatedAt` timestamps must match `request.time` on creation, and `createdAt` is immutable while `updatedAt == request.time` on update.
7. Numeric financial and quantity fields must be `number` (`int` or `float`), non-negative (`>= 0`), and `paidAmount <= totalAmount` on expenses.

## 2. Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Project Create**: Creating `/projects/p1` with `ownerId: "victim_uid"` while signed in as `attacker_uid`. -> Must fail (`PERMISSION_DENIED`).
2. **Unverified Email Bypass**: Creating or reading `/projects/p1` with `email_verified: false`. -> Must fail (`PERMISSION_DENIED`).
3. **Cross-Tenant Subcollection Injection**: Attacker creates `/projects/victim_project/expenses/e1` with `ownerId: attacker_uid` and `projectId: "victim_project"`. -> Must fail Master Gate (`PERMISSION_DENIED`).
4. **Shadow / Ghost Field Injection**: Adding `{ "isVerified": true }` or `{ "adminOverride": 1 }` on `Expense` create or update. -> Must fail `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.
5. **Owner Transfer on Update**: Updating `/projects/p1` to change `ownerId` to another UID. -> Must fail (`PERMISSION_DENIED`).
6. **Parent Project Re-Parenting**: Updating an expense to change `projectId` to another project. -> Must fail (`PERMISSION_DENIED`).
7. **Resource Poisoning via Oversized ID**: Creating `/projects/p1/expenses/<200-char-junk-id>`. -> Must fail `isValidId()`.
8. **Denial-of-Wallet Oversized String**: Creating an expense with a 10KB `notes` or `title` string. -> Must fail `.size() <= 400` / `<= 160`.
9. **Client Timestamp Forgery**: Creating an expense with a backdated `createdAt` instead of `request.time`. -> Must fail `createdAt == request.time`.
10. **Negative Financial Value / Overpaid Corruption**: Creating an expense with `totalAmount: -500` or `paidAmount > totalAmount`. -> Must fail (`PERMISSION_DENIED`).
11. **Blanket List Query Scraping**: Listing `/projects` or `/projects/{pid}/expenses` without filtering `where('ownerId', '==', auth.uid)`. -> Must fail (`PERMISSION_DENIED`).
12. **Type Poisoning on Update**: Updating `totalAmount` on an expense to `"1000"` (string instead of number) or `phase` to `"invalid_phase"`. -> Must fail `isValidExpense()`.
