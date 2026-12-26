-- Active: 1797581647139@@127.0.0.1@3306@bookstore
USE bookstore;
DROP PROCEDURE IF EXISTS logout;
-- Empty cart on logout logic
DELIMITER //
CREATE Procedure logout(IN logout_user_id INT)
    BEGIN
        DELETE FROM cart WHERE cart.user_id=logout_user_id;
    END //
DELIMITER ;

DROP PROCEDURE IF EXISTS checkout;
DELIMITER //

-- Checkout Logic
CREATE Procedure checkout(IN checkout_user_id INT,IN checkout_card_number VARCHAR(16),IN checkout_card_expiry_date DATE,OUT customer_order_id INT)
    BEGIN

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
        BEGIN
            ROLLBACK; -- undos what it did.
            DROP TEMPORARY TABLE IF EXISTS checkout_cart_items;
            RESIGNAL; -- rethrows the error.
    END;

    -- validate the card
    IF checkout_card_number is NULL or checkout_card_number NOT REGEXP '^[0-9]{16}$' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid card number: it must be 16 digits.';
    END IF;

    IF checkout_card_expiry_date is NULL or checkout_card_expiry_date< CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This card has already expired.';
    END IF;

    -- Stage cart lines before inserting book_order rows. The book_order trigger
    -- may update Book, so the INSERT must not also select from Book.
    DROP TEMPORARY TABLE IF EXISTS checkout_cart_items;
    CREATE TEMPORARY TABLE checkout_cart_items (
        ISBN VARCHAR(17) NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(8,2) NOT NULL
    );
    INSERT INTO checkout_cart_items (ISBN, quantity, unit_price)
    SELECT c.ISBN, c.quantity, b.price
    FROM cart c
    JOIN book b ON b.ISBN = c.ISBN
    WHERE c.user_id = checkout_user_id;

    -- We open a temporary workspace so that if any errors occur we can rollback.
    START TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM cart WHERE user_id = checkout_user_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Your cart is empty.';
        END IF;

        -- Create the order
        INSERT INTO customer_order
        (order_date, card_number, card_expiry_date, user_id)
        VALUES
        (CURRENT_DATE,RIGHT(checkout_card_number,4),checkout_card_expiry_date,checkout_user_id);
        -- We only store the last 4 digits in the card number.

        -- Store the order_id
        SET customer_order_id=LAST_INSERT_ID();

        -- Create book orders
       INSERT INTO book_order (order_id, ISBN, quantity, unit_price)
       SELECT customer_order_id, ISBN, quantity, unit_price
       FROM checkout_cart_items;

        -- Older database setups may not have the book_order stock trigger.
        -- In that case, deduct stock here; otherwise the trigger already did it.
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.TRIGGERS
            WHERE TRIGGER_SCHEMA = DATABASE()
              AND TRIGGER_NAME = 'decrease_stock'
        ) THEN
            UPDATE book b
            JOIN checkout_cart_items c ON b.ISBN = c.ISBN
            SET b.quantity = b.quantity - c.quantity;
        END IF;

        -- Empty the cart
        DELETE FROM cart WHERE cart.user_id=checkout_user_id;

        -- This permanently changes the database
        COMMIT;
        DROP TEMPORARY TABLE IF EXISTS checkout_cart_items;
    END//
DELIMITER ;

DROP PROCEDURE IF EXISTS past_orders;
-- Past Orders logic.
DELIMITER //
CREATE PROCEDURE past_orders(IN past_orders_user_id INT)
    BEGIN
        SELECT c.order_id, c.order_date, bo.ISBN, b.title, bo.quantity, bo.unit_price,
               SUM(bo.quantity * bo.unit_price) OVER (PARTITION BY c.order_id) AS total_price
               -- partition splits by order_id and puts the total price next to each row.
               -- GROUP BY will collapse the same order_ids into one row.
        FROM customer_order c
        JOIN book_order bo ON c.order_id = bo.order_id
        JOIN book b        ON bo.ISBN    = b.ISBN
        WHERE c.user_id = past_orders_user_id
        ORDER BY c.order_date DESC, c.order_id DESC;
    END //
DELIMITER ;

    
