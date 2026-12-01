
CREATE DATABASE IF NOT EXISTS shiksha_vertex
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE shiksha_vertex;


-- Admins Table
CREATE TABLE IF NOT EXISTS admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- Courses Table
CREATE TABLE IF NOT EXISTS courses (
    course_id INT AUTO_INCREMENT PRIMARY KEY,
    course_name VARCHAR(180) NOT NULL,
    course_code VARCHAR(60) UNIQUE,
    description TEXT,
    duration VARCHAR(80),
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- Students Table
CREATE TABLE IF NOT EXISTS students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    student_name VARCHAR(180) NOT NULL,
    email VARCHAR(180) UNIQUE,
    mobile VARCHAR(30),
    enrollment_id VARCHAR(100) UNIQUE,
    course_id INT NULL,
    batch VARCHAR(100),
    source ENUM('individual', 'bulk') NOT NULL DEFAULT 'individual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_student_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id)
        ON DELETE SET NULL
);


-- Certificate Templates Table
CREATE TABLE IF NOT EXISTS certificate_templates (
    template_id INT AUTO_INCREMENT PRIMARY KEY,
    template_name VARCHAR(180) NOT NULL,
    orientation ENUM('portrait', 'landscape') NOT NULL DEFAULT 'landscape',
    file_path VARCHAR(500),
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- Generated Certificates Table
CREATE TABLE IF NOT EXISTS generated_certificates (
    certificate_id INT AUTO_INCREMENT PRIMARY KEY,
    certificate_number VARCHAR(100) NOT NULL UNIQUE,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    template_id INT NOT NULL,
    completion_date DATE,
    file_path VARCHAR(500) NOT NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_cert_student
        FOREIGN KEY (student_id)
        REFERENCES students(student_id),

    CONSTRAINT fk_cert_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    CONSTRAINT fk_cert_template
        FOREIGN KEY (template_id)
        REFERENCES certificate_templates(template_id)
);
