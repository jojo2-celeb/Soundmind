CREATE DATABASE IF NOT EXISTS soundmindset CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE soundmindset;

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
);
INSERT IGNORE INTO roles(name) VALUES ('admin'),('customer');

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL DEFAULT 2,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(40),
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY(role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE
);
INSERT IGNORE INTO categories(name,slug) VALUES
('Guitars','guitars'),('Drums & Percussion','drums-percussion'),
('Keyboards','keyboards'),('Microphones','microphones'),
('Speakers & Subwoofers','speakers-subwoofers'),('Mixers & Amplifiers','mixers-amplifiers'),
('DJ Equipment','dj-equipment'),('Lighting & LED','lighting-led'),('Accessories','accessories');
INSERT IGNORE INTO categories(name,slug) VALUES
('Keyboards & Organs','church-keyboards-organs'),
('Drum Kits & Percussion','church-drums-percussion'),
('Guitars & Bass','church-guitars-bass'),
('Microphones','church-microphones'),
('Speakers & Subwoofers','church-speakers-subwoofers'),
('LED Screens & Video Walls','led-screens-video-walls'),
('Stage Lighting & Trussing','stage-lighting-trussing'),
('Cables & Audio Accessories','cables-audio-accessories');
UPDATE categories SET name=CASE slug
  WHEN 'church-keyboards-organs' THEN 'Keyboards & Organs'
  WHEN 'church-drums-percussion' THEN 'Drum Kits & Percussion'
  WHEN 'church-guitars-bass' THEN 'Guitars & Bass'
  WHEN 'church-microphones' THEN 'Microphones'
  WHEN 'church-speakers-subwoofers' THEN 'Speakers & Subwoofers'
  ELSE name
END WHERE slug IN (
  'church-keyboards-organs','church-drums-percussion','church-guitars-bass',
  'church-microphones','church-speakers-subwoofers'
);

CREATE TABLE IF NOT EXISTS brands (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NULL,
  brand_id INT NULL,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL UNIQUE,
  sku VARCHAR(80) UNIQUE,
  description TEXT,
  price_ugx DECIMAL(14,2) NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  is_sample BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY(brand_id) REFERENCES brands(id) ON DELETE SET NULL,
  INDEX idx_products_name(name),
  INDEX idx_products_category(category_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  delivery_address TEXT NOT NULL,
  total_ugx DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('pending','reviewing','accepted','processing','ready','completed','cancelled') NOT NULL DEFAULT 'pending',
  payment_method ENUM('cash_on_delivery','bank_transfer','payment_gateway_pending') NOT NULL DEFAULT 'cash_on_delivery',
  payment_reference VARCHAR(190),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_orders_status(status)
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  product_id BIGINT NULL,
  product_name VARCHAR(180) NOT NULL,
  unit_price_ugx DECIMAL(14,2) NOT NULL,
  quantity INT NOT NULL,
  FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event_bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_date DATE NULL,
  location VARCHAR(220) NOT NULL,
  audience_size INT NULL,
  requirements TEXT,
  budget_range VARCHAR(100),
  status ENUM('pending','reviewing','accepted','declined','completed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rental_equipment (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT,
  daily_rate_ugx DECIMAL(14,2) NULL,
  quantity_available INT NOT NULL DEFAULT 1,
  image_url VARCHAR(500),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS rental_requests (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  delivery_location VARCHAR(220) NOT NULL,
  requirements TEXT,
  status ENUM('pending','approved','declined','out','returned','cancelled') NOT NULL DEFAULT 'pending',
  deposit_ugx DECIMAL(14,2) NULL,
  return_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK(end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS rental_request_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  rental_request_id BIGINT NOT NULL,
  equipment_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  quoted_daily_rate_ugx DECIMAL(14,2) NULL,
  FOREIGN KEY(rental_request_id) REFERENCES rental_requests(id) ON DELETE CASCADE,
  FOREIGN KEY(equipment_id) REFERENCES rental_equipment(id)
);

CREATE TABLE IF NOT EXISTS service_enquiries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(190),
  phone VARCHAR(40),
  enquiry_type ENUM('importation','manufacturing','stage_led','general_quote') NOT NULL DEFAULT 'general_quote',
  product_or_service VARCHAR(180) NOT NULL,
  specifications TEXT,
  quantity INT NULL,
  budget VARCHAR(100),
  preferred_timeline VARCHAR(120),
  location VARCHAR(220),
  status ENUM('pending','reviewing','quoted','closed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40),
  subject VARCHAR(180) NOT NULL,
  enquiry_category VARCHAR(100),
  message TEXT NOT NULL,
  status ENUM('new','read','replied','closed') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT,
  image_url VARCHAR(500),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS testimonials (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  quote TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS business_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value TEXT
);

INSERT IGNORE INTO business_settings(setting_key,setting_value) VALUES
('company_name','SoundMind'),
('phone','Replace with official phone number'),
('email','Replace with official business email'),
('address','Replace with official business address'),
('business_hours','Replace with official business hours');

UPDATE business_settings SET setting_value='SoundMind' WHERE setting_key='company_name';
