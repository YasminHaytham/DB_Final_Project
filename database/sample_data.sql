-- Bookstore sample data
USE bookstore;

-- =========================================
-- 1. PUBLISHERS
-- =========================================

INSERT INTO Publisher (publisher_id, name, address) VALUES
(1, 'Pearson', 'London, UK'),
(2, 'Oxford University Press', 'Oxford, UK'),
(3, 'Penguin Books', 'New York, USA'),
(4, 'Cambridge University Press', 'Cambridge, UK');


-- =========================================
-- 2. PUBLISHER PHONE NUMBERS
-- =========================================

INSERT INTO Publisher_Phone (publisher_id, phone_number) VALUES
(1, '02071234567'),
(1, '02071234568'),
(2, '01865123456'),
(3, '2125550100'),
(4, '01223345678');


-- =========================================
-- 3. USERS
-- =========================================

INSERT INTO User
(user_id, username, password_hashed, email, first_name,
 last_name, phone, shipping_address, role)
VALUES
(1, 'admin', 'admin_hash', 'admin@bookstore.com',
 'System', 'Admin', NULL, NULL, 'Admin'),

(2, 'ahmed', 'password_hash', 'ahmed@gmail.com',
 'Ahmed', 'Ali', '01011111111', 'Alexandria, Egypt', 'Customer'),

(3, 'sara', 'password_hash', 'sara@gmail.com',
 'Sara', 'Mohamed', '01022222222', 'Cairo, Egypt', 'Customer'),

(4, 'omar', 'password_hash', 'omar@gmail.com',
 'Omar', 'Hassan', '01033333333', 'Giza, Egypt', 'Customer'),

(5, 'mariam', 'password_hash', 'mariam@gmail.com',
 'Mariam', 'Ibrahim', '01044444444', 'Alexandria, Egypt', 'Customer'),

(6, 'youssef', 'password_hash', 'youssef@gmail.com',
 'Youssef', 'Khaled', '01055555555', 'Cairo, Egypt', 'Customer'),

(7, 'nour', 'password_hash', 'nour@gmail.com',
 'Nour', 'Samir', '01066666666', 'Mansoura, Egypt', 'Customer');


-- =========================================
-- 4. BOOKS
-- All initial quantities are ABOVE thresholds
-- =========================================

INSERT INTO Book
(ISBN, title, category, price, quantity,
 publication_year, threshold, publisher_id)
VALUES
('9780132350884', 'Clean Code', 'Science', 450.00, 80, 2008, 15, 1),

('9780201616224', 'The Pragmatic Programmer', 'Science', 500.00, 65, 1999, 12, 1),

('9780596007126', 'Head First Design Patterns', 'Science', 400.00, 70, 2004, 10, 1),

('9780199535569', 'The Art of War', 'History', 180.00, 55, 2008, 10, 2),

('9780141439518', 'Pride and Prejudice', 'Art', 150.00, 90, 2002, 20, 3),

('9780140449136', 'The Odyssey', 'Art', 220.00, 60, 2003, 12, 3),

('9781107616857', 'A Brief History of Time', 'Science', 300.00, 75, 2011, 15, 4),

('9780521618748', 'The History of Mathematics', 'History', 350.00, 50, 2006, 10, 4);


-- =========================================
-- 5. AUTHORS
-- =========================================

INSERT INTO Author (author_id, name) VALUES
(1, 'Robert C. Martin'),
(2, 'Andrew Hunt'),
(3, 'David Thomas'),
(4, 'Eric Freeman'),
(5, 'Elisabeth Robson'),
(6, 'Sun Tzu'),
(7, 'Jane Austen'),
(8, 'Homer'),
(9, 'Stephen Hawking'),
(10, 'David M. Burton');


-- =========================================
-- 6. BOOK AUTHORS
-- =========================================

INSERT INTO Book_Author (ISBN, author_id) VALUES
('9780132350884', 1),
('9780201616224', 2),
('9780201616224', 3),
('9780596007126', 4),
('9780596007126', 5),
('9780199535569', 6),
('9780141439518', 7),
('9780140449136', 8),
('9781107616857', 9),
('9780521618748', 10);


-- =========================================
-- 7. PUBLISHER ORDERS
-- Includes Pending and Confirmed examples
-- =========================================

INSERT INTO Publisher_Order
(order_id, order_date, status, quantity, ISBN, user_id)
VALUES
(1, '2026-06-10 10:00:00', 'Confirmed', 25, '9780132350884', 1),
(2, '2026-08-15 11:30:00', 'Confirmed', 25, '9780201616224', 1),
(3, '2026-11-20 09:00:00', 'Pending', 25, '9780596007126', NULL),
(4, '2026-12-05 14:00:00', 'Pending', 25, '9780141439518', NULL);


-- =========================================
-- 8. CUSTOMER ORDERS
-- Orders cover more than three months
-- =========================================

INSERT INTO Customer_Order
(order_id, order_date, card_number, card_expiry_date, user_id)
VALUES
(1, '2026-05-10 12:00:00', '1234', '2028-06-30', 2),
(2, '2026-06-15 14:00:00', '2345', '2028-07-31', 3),
(3, '2026-07-20 16:30:00', '3456', '2029-01-31', 4),
(4, '2026-08-05 10:15:00', '4567', '2028-12-31', 5),

(5, '2026-09-20 11:00:00', '1234', '2028-06-30', 2),
(6, '2026-09-25 13:30:00', '2345', '2028-07-31', 3),
(7, '2026-10-05 15:00:00', '3456', '2029-01-31', 4),
(8, '2026-10-18 12:45:00', '4567', '2028-12-31', 5),
(9, '2026-10-25 17:00:00', '5678', '2029-03-31', 6),

(10, '2026-11-05 09:30:00', '1234', '2028-06-30', 2),
(11, '2026-11-15 16:00:00', '2345', '2028-07-31', 3),
(12, '2026-11-25 13:00:00', '6789', '2029-05-31', 7),
(13, '2026-12-02 18:00:00', '3456', '2029-01-31', 4),
(14, '2026-12-10 11:30:00', '4567', '2028-12-31', 5),
(15, '2026-12-15 14:00:00', '5678', '2029-03-31', 6);


-- =========================================
-- 9. BOOK ORDER DETAILS
-- =========================================

INSERT INTO Book_Order (order_id, ISBN, quantity, unit_price) VALUES


(1, '9780132350884', 2, 450.00),
(1, '9780141439518', 1, 150.00),


(2, '9780201616224', 2, 500.00),
(2, '9780596007126', 1, 400.00),


(3, '9780199535569', 3, 180.00),


(4, '9781107616857', 2, 300.00),
(4, '9780521618748', 1, 350.00),


(5, '9780132350884', 3, 450.00),
(5, '9780201616224', 1, 500.00),

(6, '9780141439518', 2, 150.00),


(7, '9780596007126', 2, 400.00),
(7, '9781107616857', 1, 300.00),

(8, '9780140449136', 2, 220.00),

(9, '9780521618748', 2, 350.00),


(10, '9780132350884', 2, 450.00),
(10, '9780199535569', 1, 180.00),

(11, '9780201616224', 3, 500.00),

(12, '9780141439518', 4, 150.00),


(13, '9780596007126', 2, 400.00),

(14, '9781107616857', 3, 300.00),
(14, '9780140449136', 1, 220.00),

(15, '9780132350884', 1, 450.00),
(15, '9780521618748', 2, 350.00);


-- =========================================
-- 10. SHOPPING CARTS
-- A few customers have books in their carts
-- =========================================

INSERT INTO Cart (user_id, ISBN, quantity) VALUES
(2, '9780596007126', 1),
(3, '9780141439518', 2),
(5, '9781107616857', 1),
(7, '9780201616224', 1);

-- NEW AUTHORS
INSERT INTO Author (author_id, name) VALUES
(11, 'E. H. Gombrich'),
(12, 'Jared Diamond'),
(13, 'Vyasa'),
(14, 'Gautama Buddha'),
(15, 'C. S. Lewis'),
(16, 'Tim Marshall'),
(17, 'Judith Schalansky'),
(18, 'Michael Blanding');

-- NEW BOOKS
INSERT INTO Book
(ISBN, title, category, price, quantity, publication_year, threshold, publisher_id)
VALUES
('9781000000011', 'The Story of Art', 'Art', 380.00, 40, 1950, 8, 2),
('9781000000028', 'Guns, Germs, and Steel', 'History', 320.00, 45, 1997, 10, 3),
('9781000000035', 'The Bhagavad Gita', 'Religion', 250.00, 50, 2003, 10, 3),
('9781000000042', 'The Dhammapada', 'Religion', 200.00, 40, 2001, 8, 2),
('9781000000059', 'Mere Christianity', 'Religion', 260.00, 35, 2001, 8, 1),
('9781000000066', 'Prisoners of Geography', 'Geography', 330.00, 60, 2015, 12, 1),
('9781000000073', 'Atlas of Remote Islands', 'Geography', 420.00, 30, 2009, 6, 4),
('9781000000080', 'The Map Thief', 'Geography', 310.00, 11, 2014, 10, 4);

-- LINK BOOKS TO AUTHORS
INSERT INTO Book_Author (ISBN, author_id) VALUES
('9781000000011', 11),
('9781000000028', 12),
('9781000000035', 13),
('9781000000042', 14),
('9781000000059', 15),
('9781000000066', 16),
('9781000000073', 17),
('9781000000080', 18);

-- NEW CUSTOMER ORDERS
INSERT INTO Customer_Order
(order_id, order_date, card_number, card_expiry_date, user_id)
VALUES
(16, '2026-10-28 10:00:00', '1234', '2028-06-30', 2),
(17, '2026-11-10 15:30:00', '2345', '2028-07-31', 3),
(18, '2026-11-28 12:00:00', '6789', '2029-05-31', 7),
(19, '2026-12-08 17:00:00', '5678', '2029-03-31', 6),
(20, '2026-12-12 13:00:00', '4567', '2028-12-31', 5);

-- NEW BOOK ORDER DETAILS
INSERT INTO Book_Order (order_id, ISBN, quantity, unit_price) VALUES
(16, '9781000000011', 2, 380.00),
(16, '9781000000035', 1, 250.00),

(17, '9781000000028', 3, 320.00),
(17, '9781000000066', 2, 330.00),

(18, '9781000000042', 2, 200.00),
(18, '9781000000073', 1, 420.00),

(19, '9781000000059', 2, 260.00),
(19, '9781000000080', 3, 310.00),

(20, '9781000000011', 1, 380.00),
(20, '9781000000028', 1, 320.00),
(20, '9781000000035', 2, 250.00);

UPDATE `user` SET password_hashed = '$2b$10$fT6Xz4FgFNI.tbU7PdLu6uj2KeIa8h55GC9OBFPM33wN2wds9KJNe' WHERE `role` = 'Admin';
UPDATE `user` SET password_hashed = '$2b$10$X1i7dZY4SoII0qkd4mW17e9js5amn2imq.ju3F8kgdQuZ6aqRh81G' WHERE `role` = 'Customer';