-- Active: 1797581647139@@127.0.0.1@3306@bookstore
-- Bookstore schema
DROP DATABASE IF EXISTS bookstore;   -- development only: deletes all data on every run
CREATE DATABASE bookstore;
USE bookstore;

CREATE TABLE publisher(
    publisher_id INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `address` VARCHAR(255)
);

CREATE TABLE publisher_phone(
    publisher_id INT,
    phone_number VARCHAR(20),
    PRIMARY KEY(publisher_id, phone_number),
    Constraint pub_phone
    Foreign Key (publisher_id) REFERENCES publisher (publisher_id) ON DELETE CASCADE
);

CREATE TABLE book(
    ISBN VARCHAR(17) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category ENUM('Science','Art','Religion','History','Geography') NOT NULL,
    price DECIMAL(8,2) NOT NULL CHECK(price>0),
    quantity INT NOT NULL DEFAULT 0 CHECK(quantity>=0),
    publication_year SMALLINT NOT NULL CHECK(publication_year>0),
    threshold INT NOT NULL CHECK(threshold>=0),
    publisher_id INT NOT NULL,
    Constraint book_publisher
    Foreign Key (publisher_id) REFERENCES publisher (publisher_id)
);

CREATE TABLE author(
    author_id INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL
);

CREATE TABLE book_author(
    ISBN VARCHAR(17),
    author_id INT,
    PRIMARY KEY(ISBN,author_id),
    Constraint book_author_isbn
    Foreign Key (ISBN) REFERENCES book(ISBN) ON DELETE CASCADE ON UPDATE CASCADE,
    Constraint book_author_id
    Foreign Key (author_id) REFERENCES author(author_id) ON DELETE CASCADE
);

CREATE TABLE `user` (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hashed VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    shipping_address VARCHAR(255),
    `role` ENUM('Admin','Customer') NOT NULL DEFAULT 'Customer',
    CHECK(`role`='Admin' OR (phone IS NOT NULL AND shipping_address IS NOT NULL))
);

CREATE TABLE publisher_order(
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `status` ENUM('Pending','Confirmed') NOT NULL DEFAULT 'Pending',
    quantity INT NOT NULL CHECK(quantity>0),
    ISBN VARCHAR(17) NOT NULL,
    user_id INT NULL,
    Constraint publisher_order_isbn
    Foreign Key (ISBN) REFERENCES book(ISBN) ON UPDATE CASCADE,
    Constraint publisher_order_user
    Foreign Key (user_id) REFERENCES `user`(user_id)
);

CREATE TABLE customer_order(
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    card_number VARCHAR(4) NOT NULL CHECK(card_number REGEXP '^[0-9]{4}$'),
    card_expiry_date DATE NOT NULL,
    user_id INT NOT NULL,
    Constraint customer_order_user
    Foreign Key (user_id) REFERENCES `user`(user_id)
);

CREATE TABLE book_order(
    order_id INT,
    ISBN VARCHAR(17),
    PRIMARY KEY(order_id,ISBN),
    quantity INT NOT NULL CHECK(quantity>0),
    unit_price DECIMAL(8,2) NOT NULL CHECK(unit_price>0),
    Constraint book_order_isbn
    Foreign Key (ISBN) REFERENCES book(ISBN) ON UPDATE CASCADE,
    Constraint book_order_id
    Foreign Key (order_id) REFERENCES customer_order(order_id) ON DELETE CASCADE
);

CREATE TABLE cart(
    user_id INT,
    ISBN VARCHAR(17),
    PRIMARY KEY(user_id,ISBN),
    quantity INT NOT NULL DEFAULT 1 CHECK(quantity>0),
    Constraint cart_isbn
    Foreign Key (ISBN) REFERENCES book(ISBN) ON DELETE CASCADE ON UPDATE CASCADE,
    Constraint cart_user
    Foreign Key (user_id) REFERENCES `user`(user_id) ON DELETE CASCADE
);

CREATE INDEX indx_order_date ON customer_order(order_date);
CREATE INDEX indx_category ON book(category);
CREATE INDEX indx_book_title ON book(title);
