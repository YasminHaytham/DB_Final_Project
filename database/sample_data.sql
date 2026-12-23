-- Bookstore test seed for the Fall 2026 project.
-- Run against the existing bookstore schema after schema.sql and triggers.sql.
-- This clears current rows from the bookstore tables, then inserts a deterministic test dataset.
-- Demo password for every account below: TestPass123!

USE bookstore;

-- Clear rows in foreign-key order. This does not drop the database or tables.
DELETE FROM book_order;
DELETE FROM cart;
DELETE FROM customer_order;
DELETE FROM publisher_order;
DELETE FROM book_author;
DELETE FROM book;
DELETE FROM author;
DELETE FROM publisher_phone;
DELETE FROM publisher;
DELETE FROM `user`;

ALTER TABLE publisher AUTO_INCREMENT = 1;
ALTER TABLE author AUTO_INCREMENT = 1;
ALTER TABLE `user` AUTO_INCREMENT = 1;
ALTER TABLE publisher_order AUTO_INCREMENT = 1;
ALTER TABLE customer_order AUTO_INCREMENT = 1;

-- Publishers, including addresses and multiple phone numbers.
INSERT INTO publisher (publisher_id, name, address) VALUES
(1, 'Northstar Academic Press', '10 Observatory Road, London'),
(2, 'Riverbend Books', '22 Nile Street, Cairo'),
(3, 'Atlas House', '8 Meridian Avenue, Alexandria'),
(4, 'Cedar & Ink', '41 Library Lane, Oxford');

INSERT INTO publisher_phone (publisher_id, phone_number) VALUES
(1, '+442071001001'), (1, '+442071001002'),
(2, '+20225551001'), (3, '+2035551002'), (4, '+441865551003');

-- Accounts use the application's scrypt hash format. All demo accounts use TestPass123!.
INSERT INTO `user`
(user_id, username, password_hashed, email, first_name, last_name, phone, shipping_address, `role`) VALUES
(1, 'admin', '00000000000000000000000000000001$4d88f639eefdf044c11e8c8ab5ba3de18fc8e02af56582496c5f09139f9945df033dd9f4cb7450c132690c939ce639bb4480f834be0621413885ea31921ef2e7', 'admin@test.bookstore', 'Alex', 'Admin', NULL, NULL, 'Admin'),
(2, 'customer1', '00000000000000000000000000000002$70411ea185fa0029620410abcd17ab6e1b8d1ce666dfa36cf2ce226309537452057cfbb43171bd614728da7a3d7a85c058d7f8ae3ed12fce92f6ae500c919fdf', 'customer1@test.bookstore', 'Amina', 'Saleh', '01000000001', '1 Palm Street, Cairo', 'Customer'),
(3, 'customer2', '00000000000000000000000000000003$5bea7742145b8419cc9530151b5e68220efebee52cb79dc27f702e182b4f5104afe6c4908e640f3891dda8d9581e6aa047d64188bd410c343c2ebb58dbd450d1', 'customer2@test.bookstore', 'Omar', 'Nabil', '01000000002', '2 Palm Street, Cairo', 'Customer'),
(4, 'customer3', '00000000000000000000000000000004$e5dd47ad66a688c6ef63693a1ef0d5f365910eb988abfb84731eb8915d1228199aefa8e8ee59fa797a7f972e2b8cf0d7b9c45b26fcac3ff199c09474d3beb8e6', 'customer3@test.bookstore', 'Mona', 'Adel', '01000000003', '3 Palm Street, Alexandria', 'Customer'),
(5, 'customer4', '00000000000000000000000000000005$ad0e4606d409b4f3ba6f76d9d9ce176a672d11249498acfda624e65ff148c69713d7407eb0d5d87eef44e4e384e27d7505f6b2ce7631fac6fe0f5a9aedc347d8', 'customer4@test.bookstore', 'Youssef', 'Kamal', '01000000004', '4 Palm Street, Giza', 'Customer'),
(6, 'customer5', '00000000000000000000000000000006$7ff87a8bea64885d6440f2591270a195c6155a6e5996115a886a664e44c0bf0734b9d6cbe044da482d0317c4849b0dbdf9f05eeeff8cdc13cc0fe5ae7ebab9b2', 'customer5@test.bookstore', 'Laila', 'Hassan', '01000000005', '5 Palm Street, Mansoura', 'Customer'),
(7, 'customer6', '00000000000000000000000000000007$f354cf9676327acb4b816860b114d7f933fdc23de8035316983a9a8090aa62d3c53d5443d3e107b0f2fbe759ba1e44b08c8b4f08de013ccfa245b5631f73215', 'customer6@test.bookstore', 'Karim', 'Fouad', '01000000006', '6 Palm Street, Tanta', 'Customer');

-- Three or more books in every category; the extra Science book is for the threshold trigger test.
-- All books start above their threshold so the seed itself does not fire the stock trigger.
INSERT INTO book (ISBN, title, category, price, quantity, publication_year, threshold, publisher_id) VALUES
('9780000001001', 'Signals in the Cosmos', 'Science', 420.00, 60, 2021, 10, 1),
('9780000001002', 'The Living Cell', 'Science', 315.00, 55, 2019, 10, 1),
('9780000001003', 'Everyday Physics', 'Science', 275.00, 50, 2020, 8, 4),
('9780000001004', 'Threshold Trigger Demo', 'Science', 199.00, 30, 2022, 10, 2),
('9780000002001', 'Lines and Light', 'Art', 180.00, 50, 2018, 8, 2),
('9780000002002', 'A History of Color', 'Art', 225.00, 45, 2022, 8, 3),
('9780000002003', 'The Printed Page', 'Art', 160.00, 40, 2020, 8, 4),
('9780000003001', 'Worlds of Belief', 'Religion', 240.00, 45, 2021, 8, 2),
('9780000003002', 'Wisdom Traditions', 'Religion', 195.00, 40, 2017, 8, 3),
('9780000003003', 'Stories of Faith', 'Religion', 210.00, 35, 2019, 8, 1),
('9780000004001', 'Empires and Exchange', 'History', 330.00, 50, 2016, 10, 3),
('9780000004002', 'The Modern Century', 'History', 285.00, 42, 2023, 8, 4),
('9780000004003', 'Maps of the Past', 'History', 205.00, 38, 2015, 8, 1),
('9780000005001', 'Rivers of the World', 'Geography', 260.00, 48, 2020, 8, 4),
('9780000005002', 'Cities and Climate', 'Geography', 345.00, 44, 2024, 8, 1),
('9780000005003', 'An Island Atlas', 'Geography', 295.00, 36, 2018, 10, 2);

INSERT INTO author (author_id, name) VALUES
(1, 'Nadia Farouk'), (2, 'Samir Haddad'), (3, 'Maya Nasser'), (4, 'Peter Rowan'),
(5, 'Leila Mansour'), (6, 'David Chen'), (7, 'Rania Said'), (8, 'James Okafor'),
(9, 'Salma Younes'), (10, 'Ethan Brooks'), (11, 'Hana Ali'), (12, 'Mina George'),
(13, 'Tariq Aziz'), (14, 'Luca Moretti'), (15, 'Dina Fawzi'), (16, 'Noah Reed'),
(17, 'Farah Khalil'), (18, 'Adam Wells'), (19, 'Yara Amin');

-- Two books have multiple authors for search and display testing.
INSERT INTO book_author (ISBN, author_id) VALUES
('9780000001001', 1), ('9780000001001', 2),
('9780000001002', 3), ('9780000001003', 4), ('9780000001004', 5),
('9780000002001', 6), ('9780000002001', 7), ('9780000002002', 8), ('9780000002003', 9),
('9780000003001', 10), ('9780000003002', 11), ('9780000003003', 12),
('9780000004001', 13), ('9780000004002', 14), ('9780000004003', 15),
('9780000005001', 16), ('9780000005002', 17), ('9780000005003', 18), ('9780000005003', 19);

-- Recent orders test the last-three-month customer report. The 130-day-old order must be excluded.
-- The first five dates also provide a known sales window: current date minus 30 days through minus 1 day.
INSERT INTO customer_order (order_id, order_date, card_number, card_expiry_date, user_id) VALUES
(1, DATE_SUB(NOW(), INTERVAL 7 DAY), '1111', '2028-12-31', 2),
(2, DATE_SUB(NOW(), INTERVAL 14 DAY), '2222', '2028-12-31', 3),
(3, DATE_SUB(NOW(), INTERVAL 21 DAY), '3333', '2028-12-31', 4),
(4, DATE_SUB(NOW(), INTERVAL 28 DAY), '4444', '2028-12-31', 5),
(5, DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY) + INTERVAL 12 HOUR, '5555', '2028-12-31', 6),
(6, DATE_SUB(NOW(), INTERVAL 60 DAY), '1111', '2028-12-31', 2),
(7, DATE_SUB(NOW(), INTERVAL 80 DAY), '2222', '2028-12-31', 3),
(8, DATE_SUB(NOW(), INTERVAL 130 DAY), '6666', '2028-12-31', 7);

-- Multiple dates, customers, categories, and quantities for sales/customer/top-book reports.
INSERT INTO book_order (order_id, ISBN, quantity, unit_price) VALUES
(1, '9780000001001', 3, 420.00), (1, '9780000004001', 1, 330.00),
(2, '9780000002001', 2, 180.00), (2, '9780000001002', 1, 315.00),
(3, '9780000003001', 4, 240.00), (3, '9780000003003', 1, 210.00), (3, '9780000005001', 1, 260.00),
(4, '9780000004002', 3, 285.00), (4, '9780000004003', 1, 205.00), (4, '9780000002002', 1, 225.00),
(5, '9780000005002', 2, 345.00), (5, '9780000003002', 1, 195.00),
(6, '9780000001001', 2, 420.00), (6, '9780000001002', 3, 315.00), (6, '9780000002001', 2, 180.00),
(7, '9780000003001', 1, 240.00), (7, '9780000004001', 2, 330.00), (7, '9780000005003', 3, 295.00),
(8, '9780000001003', 2, 275.00), (8, '9780000002003', 2, 160.00);

-- Publisher order report fixtures. Existing confirmed rows do not fire the confirmation trigger on insert.
INSERT INTO publisher_order (order_id, order_date, status, quantity, ISBN, user_id) VALUES
(1, DATE_SUB(NOW(), INTERVAL 45 DAY), 'Confirmed', 25, '9780000001001', 1),
(2, DATE_SUB(NOW(), INTERVAL 12 DAY), 'Pending', 25, '9780000001002', 1),
(3, DATE_SUB(NOW(), INTERVAL 5 DAY), 'Pending', 15, '9780000003001', 1),
(4, DATE_SUB(NOW(), INTERVAL 90 DAY), 'Confirmed', 10, '9780000002001', 1);

-- Two populated carts for view/remove/total tests; customer3 has an empty cart for add tests.
INSERT INTO cart (user_id, ISBN, quantity) VALUES
(2, '9780000001001', 2), (2, '9780000002001', 1), (3, '9780000003001', 1);

-- Quick seed verification: expect five categories, 16 books, 7 accounts,
-- at least one multi-author book, two pending publisher orders, and eight customer orders.
-- Sales report from CURRENT_DATE - 30 days to CURRENT_DATE - 1 day should show 21 books and 5865.00 total.
SELECT category, COUNT(*) AS books FROM book GROUP BY category ORDER BY category;
SELECT b.ISBN, b.title, COUNT(ba.author_id) AS author_count
FROM book b JOIN book_author ba ON ba.ISBN = b.ISBN
GROUP BY b.ISBN, b.title HAVING COUNT(ba.author_id) > 1;
SELECT `role`, COUNT(*) AS accounts FROM `user` GROUP BY `role`;
SELECT `status`, COUNT(*) AS publisher_orders FROM publisher_order GROUP BY `status`;
SELECT COUNT(*) AS customer_orders FROM customer_order;
