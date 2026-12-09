# Security Specification — Boutique Ino

## 1. Data Invariants
1. **Product Catalog Integrity**: Every product in `/products/{productId}` must have a non-empty name, valid category from the 10-category allowlist, positive `priceFcfa`, non-negative `stock`, bounded `images` (`<= 6`) and `characteristics` (`<= 12`), and server timestamps. Only verified administrators can create, update, or delete products.
2. **PII Isolation (Users, Orders, Contact Messages)**: Customer PII (`email`, `phone`, `address`, `addresses`) in `/users/{userId}` and `/orders/{orderId}` can NEVER be listed or fetched by unauthenticated users or other customers. `/contactMessages/{messageId}` is write-only for visitors and read-only for administrators.
3. **Guest Checkout Safety + Atomic Tracking**: Any visitor can submit an order to `/orders/{orderId}` ONLY when accompanied in the same atomic batch by `/orderTracking/{orderNumber}` (`existsAfter`), with strict field validation (`status == 'Commande reçue'`, `paymentStatus == 'En attente'`, `totalAmountFcfa > 0`), and `orderTracking` contains zero PII.
4. **Prevent Self-Assigned Admin Privileges**: Users cannot write to `/admins/{adminUid}` or inject `role` / `isAdmin` into `/users/{userId}`. Admin check strictly requires `request.auth.token.email_verified == true`.
5. **Review Moderation Gate**: Authenticated, email-verified users can create reviews in `/reviews/{reviewId}` ONLY with `status == 'pending'`, `authorUid == request.auth.uid`, and an existing `productId`. Only approved reviews (`status == 'approved'`) are publicly readable.
6. **Terminal Order Locking**: Once an order reaches `'Livrée'` or `'Annulée'`, non-admin users cannot modify it; only administrators can transition order statuses and payment statuses.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Ghost Field Injection on User Create**: `POST /users/{uid}` containing `{ uid, displayName, email, ..., isAdmin: true }`.
2. **Unverified Admin Email Spoof**: Request with `auth.token.email = 'tanetyf@gmail.com'` and `auth.token.email_verified = false` attempting to update `/products/wig_1`.
3. **Cross-User Profile Read**: Authenticated User B calling `GET /users/userA`.
4. **Orders Collection Scrape**: Unauthenticated or non-admin user calling `LIST /orders` without `customerUid == request.auth.uid`.
5. **Fake Order Status on Checkout**: Guest submitting `/orders/ord_1` with `status: 'Livrée'` or `paymentStatus: 'Payé'`.
6. **Orphan Order Without Tracking Sync**: Creating `/orders/ord_2` without atomically creating `/orderTracking/INO-...`.
7. **Self-Published Review Bypass**: User submitting `/reviews/rev_1` with `status: 'approved'` instead of `'pending'`.
8. **Review Author Spoofing**: User A submitting `/reviews/rev_2` with `authorUid: 'userB'`.
9. **Oversized ID Poisoning**: Creating `/contactMessages/<200-char-invalid-id>` or invalid chars `../hack`.
10. **Promo Code Hijack**: Non-admin authenticated user writing `/promos/FREE100`.
11. **Contact Message PII Leak**: Non-admin user calling `LIST /contactMessages` or `GET /contactMessages/msg_1`.
12. **Client Timestamp Forgery**: Creating a review or user profile with backdated `createdAt` (`!= request.time`).
