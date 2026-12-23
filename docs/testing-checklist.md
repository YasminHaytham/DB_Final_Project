# Bookstore system test checklist

The attached project brief is the source of all **[BRIEF]** requirements below. **[INTEGRATION]** checks cover the API, UI, database, and failure behavior needed to verify those requirements end to end. This checklist is a test plan; it does not alter the project requirements.

## Test data and setup

- [S] **[INTEGRATION]** Start MySQL, load the schema, triggers, and sample data, then start the API and frontend. Confirm the API is reachable from the browser and database connections succeed.
- [S] **[INTEGRATION]** Prepare an admin and customer account, books in every category, a book with multiple authors, and a publisher with address and phone details.
- [S] **[INTEGRATION]** Prepare stock cases: above threshold, exactly at threshold, one unit above threshold, below threshold, zero stock, and enough stock for a purchase.
- [S] **[INTEGRATION]** Prepare orders inside and outside a chosen sales date range and within/outside the most recent three months. Include enough customers/books to verify the report limits and ordering.

## Accounts, roles, and access

- [S] **[BRIEF]** Sign up with username, password, first and last name, email, phone, and shipping address. Confirm the account is created as a customer and can log in.
- [S] **[INTEGRATION]** Try duplicate username and duplicate email; expect a clear rejection and no duplicate account.
- [S] **[INTEGRATION]** Try missing or invalid required fields, malformed email, and a password shorter than the minimum; expect validation feedback and no account creation.
- [S] **[BRIEF]** Log in as a registered customer and as an admin; confirm each receives the correct role and sees the appropriate account options.
- [S] **[INTEGRATION]** Try an unknown username and an incorrect password; access must be denied without exposing account data.
- [ ] **[INTEGRATION]** Open customer-only and admin-only routes while signed out, then as the wrong role. Expect a login redirect or an access-denied/role-appropriate redirect.
- [ ] **[BRIEF]** Log out with books in the cart. Confirm the session ends and the current cart is cleared.
- [ ] **[INTEGRATION]** Use an expired or invalid token; protected API requests must be rejected and the UI must not keep showing protected data.

## Catalog and search

- [ ] **[BRIEF]** Search by exact ISBN and by title; verify the matching book appears.
- [ ] **[BRIEF]** Search by each category, author, and publisher; verify results match the selected term.
- [ ] **[BRIEF]** Verify each result shows its title, ISBN, author(s), publisher, publication year, category, price, and stock availability.
- [ ] **[INTEGRATION]** Search with a term that matches different fields on different books; verify the universal search returns their combined, non-duplicated results.
- [ ] **[INTEGRATION]** Search for a valid category with no books, such as Religion when the database has none. Verify no previous book card remains and the UI shows an empty-results state.
- [ ] **[INTEGRATION]** Simulate an API/network failure during search. Verify old results are cleared, an error is shown, and late responses from an earlier search do not replace current results.
- [ ] **[INTEGRATION]** Search an out-of-stock book and confirm it is shown as unavailable; adding it to a cart must be rejected by the backend.

## Admin: add and modify books

- [ ] **[BRIEF]** Add a book with ISBN, title, one or more authors, publisher, publication year, category, selling price, quantity, and stock threshold. Verify it appears in catalog search with correct details.
- [ ] **[BRIEF]** Check invalid book data: duplicate ISBN, missing author/title/publisher, invalid category/year, non-positive price, negative quantity, and negative threshold. Expect rejection and no partial records.
- [ ] **[BRIEF]** Search for an existing book before editing it, then update supported book details. Verify the saved values in search and the database.
- [ ] **[BRIEF]** Reduce stock after a sale and verify the UI/database stock is updated.
- [ ] **[BRIEF]** Attempt a stock update that would make stock negative. Expect rejection and unchanged stock.
- [ ] **[INTEGRATION]** Try add/edit actions as a customer; expect authorization failure and no database changes.
- [ ] **[INTEGRATION]** Verify publisher names, addresses, and phone numbers are retained in the database, including multiple phone numbers when supported.

## Publisher replenishment orders

- [ ] **[BRIEF]** Change stock from above a book’s threshold to below it. Verify exactly one pending publisher order is created with the fixed trigger quantity, correct ISBN, date, and status.
- [ ] **[INTEGRATION]** Test stock updates that do not cross the threshold (above-to-above, exactly-at, and below-to-below). Verify no unintended replenishment order is created.
- [ ] **[INTEGRATION]** Manually place a publisher order with a valid ISBN and positive quantity; verify it appears as Pending.
- [ ] **[INTEGRATION]** Attempt a publisher order with an unknown ISBN or zero/negative quantity; expect rejection and no order.
- [ ] **[BRIEF]** Confirm a pending order after receiving stock. Verify status becomes Confirmed and the ordered quantity is added to stock exactly once.
- [ ] **[INTEGRATION]** Try confirming an already-confirmed or nonexistent order; expect a clear conflict/not-found response and no stock change.
- [ ] **[BRIEF]** View pending publisher orders and verify order ID, ISBN, quantity, and order date. Also verify confirmed orders can be viewed separately.

## Admin reports

- [ ] **[BRIEF]** Run total sales for a date range. Verify total books sold and total price include orders on both boundary dates and exclude orders outside the range.
- [ ] **[INTEGRATION]** Try a start date after the end date; expect validation feedback.
- [ ] **[BRIEF]** Verify the top-customer report lists at most five customers from the last three months, sorted by total purchase amount descending.
- [ ] **[BRIEF]** For each category, verify the top-books report lists at most three books sorted by copies sold, not revenue.
- [ ] **[BRIEF]** Check the replenishment-count report for a known ISBN and verify it equals the number of publisher orders for that book.
- [ ] **[BRIEF]** Check the pending publisher report; verify it contains only unconfirmed orders with ID, ISBN, quantity, and date.
- [ ] **[INTEGRATION]** Open reports as a customer; expect access denial. Verify empty report datasets render an empty state rather than broken tables.

## Customer profile and password

- [ ] **[BRIEF]** Open the profile page and verify current personal details load.
- [ ] **[BRIEF]** Edit personal information, save, reload the page, and verify changes persist.
- [ ] **[BRIEF]** Change password using the correct current password, then log in with the new password.
- [ ] **[INTEGRATION]** Try a wrong current password, mismatched confirmation, too-short new password, and unchanged password; expect clear validation and no unintended change.
- [ ] **[INTEGRATION]** Try a duplicate email during profile update; expect rejection and preservation of the original profile.

## Cart, checkout, and order history

- [ ] **[BRIEF]** Add a book to the cart and verify title, quantity, unit price, line total, and cart total.
- [ ] **[BRIEF]** Change quantity, remove an item, and verify the cart count and totals update correctly.
- [ ] **[INTEGRATION]** Add beyond available stock; expect a clear error and unchanged cart.
- [ ] **[BRIEF]** Check out with valid card details and expiry date. Verify an order is created, stock is deducted, and the cart is emptied.
- [ ] **[BRIEF]** Check out with invalid card details or expired card; expect failure and no order, stock deduction, or cart clearing.
- [ ] **[INTEGRATION]** Change stock after adding a book but before checkout. Verify checkout handles insufficient stock without creating a partial order.
- [ ] **[BRIEF]** View past orders and verify order number/date, books, ISBNs, quantities, prices, and order totals.
- [ ] **[INTEGRATION]** Verify a new order appears in history and older orders remain unchanged.

## Database integrity and end-to-end UI

- [ ] **[BRIEF]** Verify database constraints and triggers reject invalid categories, non-positive prices/quantities where prohibited, negative stock, duplicate keys, and broken foreign-key references.
- [ ] **[INTEGRATION]** After rejected writes, verify related tables have no partial publisher, author, book, cart, or order records.
- [ ] **[INTEGRATION]** Complete the main customer path in the UI: sign up/log in → search → add to cart → checkout → view order → edit profile/change password → log out.
- [ ] **[INTEGRATION]** Complete the main admin path in the UI: log in → add/search/edit book → trigger or place publisher order → confirm it → run each report.
- [ ] **[INTEGRATION]** Check keyboard focus, labels, loading states, empty states, and error messages on login, profile, search, cart, checkout, admin forms, and reports.

## Requirements needing clarification against the current API/UI

- The brief requires publisher addresses and telephone numbers to be stored. The current add-book API/UI contract only accepts a publisher name, so the publisher-contact test above is currently expected to fail until that API/UI capability is added.
- The brief says customers can edit personal information but does not enumerate editable fields. The current profile API does not accept username changes; clarify whether username must be editable before treating that as a required failing test.
