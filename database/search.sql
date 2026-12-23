USE bookstore;
 -- implement a view so we don't repeat the joins for each query

CREATE VIEW book_search_view AS
SELECT
    b.ISBN,
    b.title,
    b.category,
    b.price,
    b.quantity,
    b.threshold,
    p.name AS publisher_name,
    GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS authors, -- Author1 , Author2 as one column
    CASE
        WHEN b.quantity > 0 THEN 'Available' -- display availability while searching
        ELSE 'Out of Stock'
    END AS availability
FROM Book b
JOIN Publisher p
    ON b.publisher_id = p.publisher_id -- for the name
LEFT JOIN Book_Author ba
    ON b.ISBN = ba.ISBN
LEFT JOIN Author a
    ON ba.author_id = a.author_id -- authors may not be assignend yet hence the left JOIN
GROUP BY
    b.ISBN,
    b.title,
    b.category,
    b.price,
    b.quantity,
    b.threshold,
    p.name;

-- queries
SELECT *
FROM book_search_view
WHERE title LIKE '%Clean Code%';

SELECT *
FROM book_search_view
WHERE publisher_name LIKE '%Publisher Name%';

SELECT *
FROM book_search_view
WHERE ISBN = '9780132350884';

SELECT *
FROM book_search_view
WHERE category = 'Science';

SELECT *
FROM book_search_view
WHERE authors LIKE '%Robert Martin%';