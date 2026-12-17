-- Bookstore triggers
USE bookstore;

DELIMITER //

CREATE TRIGGER prevent_NG_stock
BEFORE UPDATE ON Book
FOR EACH ROW
BEGIN
    IF NEW.quantity < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Book stock quantity cannot be negative';
    END IF;
END //

CREATE TRIGGER create_pub_ord
AFTER UPDATE ON Book
FOR EACH ROW
BEGIN
    IF OLD.quantity > OLD.threshold
       AND NEW.quantity < NEW.threshold THEN
        INSERT INTO Publisher_Order (ISBN, quantity)
        VALUES (NEW.ISBN, 25);
    END IF;
END //

CREATE TRIGGER update_stock_after_admin_confirms
AFTER UPDATE ON Publisher_Order
FOR EACH ROW
BEGIN
    IF OLD.status = 'Pending'
       AND NEW.status = 'Confirmed' THEN
        UPDATE Book
        SET quantity = quantity + NEW.quantity
        WHERE ISBN = NEW.ISBN;
    END IF;
END //

CREATE TRIGGER check_available_stock
BEFORE INSERT ON Book_Order
FOR EACH ROW
BEGIN
    DECLARE book_quantity INT;

    SELECT quantity INTO book_quantity
    FROM Book
    WHERE ISBN = NEW.ISBN;

    IF NEW.quantity > book_quantity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Not enough books in stock';
    END IF;
END //

CREATE TRIGGER decrease_stock
AFTER INSERT ON Book_Order
FOR EACH ROW
BEGIN
    UPDATE Book
    SET quantity = quantity - NEW.quantity
    WHERE ISBN = NEW.ISBN;
END //

DELIMITER ;
