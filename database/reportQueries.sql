USE bookstore;
-- First query
SET @start_date = '2026-09-01';
SET @end_date = '2026-12-18';

SELECT
    SUM(Book_order.quantity) AS number_of_books_sold,
    SUM(Book_Order.quantity * Book_Order.unit_price) AS total_sales
FROM Customer_Order 
JOIN Book_Order ON Customer_Order.order_id = Book_Order.order_id
WHERE Customer_Order.order_date >= @start_date
AND Customer_Order.order_date < DATE_ADD(@end_date, INTERVAL 1 DAY); -- added one day to include after midnight perchases

-- Second query

SELECT
    User.user_id,
    User.first_name,
    User.last_name,
    SUM(Book_Order.quantity * Book_Order.unit_price) AS total_purchase
FROM User 
JOIN Customer_Order ON User.user_id = Customer_Order.user_id
JOIN Book_Order ON Customer_Order.order_id = Book_Order.order_id
WHERE Customer_Order.order_date >= DATE_SUB(CURDATE(), INTERVAL 3 MONTH) -- over the last 3 month
AND Customer_Order.order_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
GROUP BY User.user_id, User.first_name, User.last_name
ORDER BY total_purchase DESC
LIMIT 5;

-- 6C Third query
set @category = 'Art';
SELECT
    book.ISBN,
    book.title,
    SUM(book_order.quantity) AS copies_sold 
FROM book_order
JOIN book ON book.ISBN = book_order.ISBN
WHERE book.category = @category
GROUP BY book.ISBN , book.title
ORDER BY copies_sold DESC
LIMIT 3;

-- 6d 4th query
SET @isbn = '9780132350884';
SELECT book.ISBN, book.title, COUNT(publisher_order.order_id) AS times_ordered
FROM book 
LEFT JOIN publisher_order  ON publisher_order.ISBN = book.ISBN
WHERE book.ISBN = @isbn
GROUP BY book.ISBN, book.title;

-- .6e 5th query
SELECT 
    order_id, 
    ISBN, 
    quantity, 
    order_date         -- the 4 columns the PDF asks for
FROM publisher_order
WHERE `status` = 'Pending'                          -- not confirmed yet
ORDER BY order_date;