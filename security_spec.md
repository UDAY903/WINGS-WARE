# Security Specification: Wings Studio

## Data Invariants
1. A contact submission MUST have a valid email and non-empty message.
2. An order MUST have at least one item and the total must be the sum of subtotal and shipping.
3. Once an order status is 'delivered', it cannot be modified.

## The "Dirty Dozen" Payloads
1. **Contact Spoofing**: Submit a contact with a 1MB message string.
2. **Order Price Tampering**: Create an order with items priced at ₹10,000 but a total of ₹1.
3. **Contact Status Escalation**: A user submits a contact form with `status: 'resolved'`.
4. **Order Ownership Hijack**: A user tries to read an order belonging to another `userId`.
5. **Contact ID Poisoning**: Trying to write a contact with a document ID containing malicious scripts.
6. **Immutable Field Update**: Attempting to change `createdAt` on an existing order.
7. **Privilege Escalation**: Attempting to update `status` to 'delivered' as a guest user.
8. **PII Leak**: Guest user attempting to list all orders to find emails.
9. **Shadow Fields**: Adding an `isAdmin: true` field to a contact submission.
10. **Timestamp Fraud**: Providing a `createdAt` timestamp from 2005.
11. **Orphaned Writes**: Creating an order without any items.
12. **Status Skipping**: Updating order from 'pending' directly to 'delivered'.

## Test Runner (Conceptual)
Tests will verify that all above payloads result in `PERMISSION_DENIED` at the Firestore layer.
