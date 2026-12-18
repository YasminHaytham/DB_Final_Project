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
            RESIGNAL; -- rethrows the error.
    END;

    -- validate the card
    IF checkout_card_number is NULL or checkout_card_number NOT REGEXP '^[0-9]{16}$' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid card number: it must be 16 digits.';
    END IF;

    IF checkout_card_expiry_date is NULL or checkout_card_expiry_date< CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This card has already expired.';
    END IF;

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
       SELECT customer_order_id, c.ISBN, c.quantity, b.price
       FROM cart c
       JOIN book b ON c.ISBN = b.ISBN
       WHERE c.user_id = checkout_user_id;

        -- Deduct Stock
        UPDATE book b JOIN cart c on b.ISBN=c.ISBN SET  b.quantity=b.quantity-c.quantity
        where c.user_id=checkout_user_id;

        -- Empty the cart
        DELETE FROM cart WHERE cart.user_id=checkout_user_id;

        -- This permanently changes the database
        COMMIT;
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

    
