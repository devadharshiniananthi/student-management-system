-- Student Management System - MySQL Schema (Figure 4.5.2)

CREATE DATABASE IF NOT EXISTS student_management;
USE student_management;

CREATE TABLE IF NOT EXISTS students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    register_no VARCHAR(20) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    year INT NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL
);

-- Optional sample records matching Figure 4.5.1
INSERT IGNORE INTO students (name, register_no, department, year, email, phone) VALUES
('Aarav Sharma', '2024CA001', 'Computer Applications', 2, 'aarav.sharma@college.edu', '9876543210'),
('Priya Nair', '2024CA002', 'Computer Applications', 2, 'priya.nair@college.edu', '9876543211'),
('Karthik Raj', '2024CA003', 'Computer Applications', 3, 'karthik.raj@college.edu', '9876543212'),
('Divya Menon', '2024CA004', 'Computer Applications', 1, 'divya.menon@college.edu', '9876543213');
