-- ============================================================================
-- Database: `apotekbersama`
-- Sistem Informasi Penjualan dan Manajemen Stok Apotek Bersama
-- Mengikuti ERD SKPL & DPPL Revisi B (users, products, carts, cart_items,
-- orders, order_items, prescriptions, payments) + Seed Data Awal
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `apotekbersama`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `apotekbersama`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET NAMES utf8mb4;
START TRANSACTION;
SET time_zone = "+00:00";

-- Hapus tabel lama jika ada (nonaktifkan FK check sementara agar bersih dari skema lama)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `prescriptions`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `cart_items`;
DROP TABLE IF EXISTS `cart`;
DROP TABLE IF EXISTS `carts`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Tabel `users` (Pelanggan & Admin/Apoteker)
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `user_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('customer','admin') NOT NULL DEFAULT 'customer',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabel `products` (Katalog Obat OTC & Obat Wajib Resep)
-- ----------------------------------------------------------------------------
CREATE TABLE `products` (
  `product_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `category` varchar(60) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(12,2) NOT NULL,
  `stock` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `is_prescription_required` tinyint(1) NOT NULL DEFAULT 0,
  `image_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabel `carts` (Keranjang Belanja Pelanggan)
-- ----------------------------------------------------------------------------
CREATE TABLE `carts` (
  `cart_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`cart_id`),
  UNIQUE KEY `uq_carts_user` (`user_id`),
  CONSTRAINT `fk_carts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 4. Tabel `cart_items` (Detail Item di Keranjang)
-- ----------------------------------------------------------------------------
CREATE TABLE `cart_items` (
  `cart_item_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `cart_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `quantity` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `is_selected` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`cart_item_id`),
  UNIQUE KEY `uq_cart_product` (`cart_id`,`product_id`),
  KEY `fk_cart_items_product` (`product_id`),
  CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`cart_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 5. Tabel `orders` (Pesanan Pelanggan)
-- ----------------------------------------------------------------------------
CREATE TABLE `orders` (
  `order_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` int(10) UNSIGNED NOT NULL,
  `shipping_address` text NOT NULL,
  `total` decimal(12,2) NOT NULL DEFAULT 0.00,
  `status` enum('waiting_prescription_check','prescription_rejected','waiting_payment','processing','shipped','completed','cancelled') NOT NULL DEFAULT 'waiting_payment',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`order_id`),
  KEY `fk_orders_user` (`user_id`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 6. Tabel `order_items` (Rincian Obat per Pesanan)
-- ----------------------------------------------------------------------------
CREATE TABLE `order_items` (
  `order_item_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `quantity` int(10) UNSIGNED NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  PRIMARY KEY (`order_item_id`),
  KEY `fk_order_items_order` (`order_id`),
  KEY `fk_order_items_product` (`product_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 7. Tabel `prescriptions` (Resep Dokter, Hash SHA-256 & Verifikasi Apoteker)
-- ----------------------------------------------------------------------------
CREATE TABLE `prescriptions` (
  `prescription_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` int(10) UNSIGNED NOT NULL,
  `verified_by` int(10) UNSIGNED DEFAULT NULL,
  `patient_name` varchar(120) NOT NULL,
  `image_path` longtext NOT NULL,
  `image_hash` varchar(128) NOT NULL,
  `is_duplicate` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `rejection_reason` text DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`prescription_id`),
  UNIQUE KEY `uq_prescriptions_order` (`order_id`),
  KEY `fk_prescriptions_verifier` (`verified_by`),
  CONSTRAINT `fk_prescriptions_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_prescriptions_verifier` FOREIGN KEY (`verified_by`) REFERENCES `users` (`user_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 8. Tabel `payments` (Pembayaran Pesanan)
-- ----------------------------------------------------------------------------
CREATE TABLE `payments` (
  `payment_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` int(10) UNSIGNED NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `payment_method` varchar(50) NOT NULL,
  `status` enum('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  `provider_reference` varchar(255) DEFAULT NULL,
  `paid_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uq_payments_order` (`order_id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================================
-- SEED DATA AWAL (Sesuai src/data/initialData.js)
-- ============================================================================

INSERT INTO `users` (`user_id`, `name`, `email`, `phone`, `password_hash`, `role`) VALUES
(1, 'Justin David', 'justin@email.com', '+62 812-3456-7890', '$2b$10$98QXAh1qFLioC3exL8PPj.kgYONv1yteODKBtbWOy1rgFJTSkuCbS', 'customer'),
(2, 'Apt. Aurel Arrazaq', 'admin@apotekbersama.id', '+62 811-9988-7766', '$2b$10$Vxcnb027LnVmPJ0a.r6dQOj9dn4vH/gvXsYGUTsPcFOdrAtjsFJ5W', 'admin');

INSERT INTO `products` (`product_id`, `name`, `category`, `description`, `price`, `stock`, `is_prescription_required`, `image_url`) VALUES
(1, 'Vitamin C 500 mg', 'Vitamin', 'Suplemen vitamin C harian untuk membantu menjaga daya tahan tubuh.', 18000.00, 24, 0, '/images/products/vitamin-c.jpg'),
(2, 'Multivitamin', 'Vitamin', 'Kombinasi vitamin dan mineral esensial untuk membantu memenuhi kebutuhan nutrisi harian.', 32000.00, 15, 0, '/images/products/multivitamin.svg'),
(3, 'Paracetamol 500 mg', 'Obat', 'Membantu meredakan demam serta nyeri ringan hingga sedang seperti sakit kepala dan sakit gigi.', 8000.00, 40, 0, '/images/products/paracetamol.jpg'),
(4, 'Amoxicillin 500 mg', 'Obat', 'Antibiotik golongan penisilin untuk infeksi bakteri. Gunakan sesuai petunjuk dokter dan wajib menyertakan resep.', 24000.00, 12, 1, '/images/products/amoxicillin.svg'),
(5, 'Termometer Digital', 'P3K', 'Alat pengukur suhu tubuh digital yang cepat, akurat, dan mudah dibaca untuk penggunaan di rumah.', 45000.00, 3, 0, '/images/products/termometer.jpg'),
(6, 'Antiseptik Luka 100 ml', 'Perawatan', 'Cairan antiseptik untuk membersihkan luka ringan agar terhindar dari infeksi.', 16000.00, 2, 0, '/images/products/antiseptik.svg'),
(7, 'Cefadroxil 500 mg', 'Obat', 'Antibiotik sefalosporin generasi pertama. Pembelian wajib melampirkan foto resep dokter yang sah.', 28000.00, 8, 1, '/images/products/cefadroxil.svg'),
(8, 'Plester Luka Kotak (10 pcs)', 'P3K', 'Plester pelindung luka steril dengan perekat nyaman dan tahan air.', 12000.00, 19, 0, '/images/products/plester.svg');

INSERT INTO `carts` (`cart_id`, `user_id`) VALUES
(1, 1);

INSERT INTO `cart_items` (`cart_item_id`, `cart_id`, `product_id`, `quantity`, `is_selected`) VALUES
(1, 1, 1, 1, 1);

INSERT INTO `orders` (`order_id`, `user_id`, `shipping_address`, `total`, `status`) VALUES
(1001, 1, 'Rumah - Justin David - Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)', 52000.00, 'waiting_prescription_check'),
(1002, 1, 'Rumah - Justin David - Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)', 42000.00, 'completed'),
(1003, 1, 'Rumah - Justin David - Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)', 25000.00, 'cancelled');

INSERT INTO `order_items` (`order_item_id`, `order_id`, `product_id`, `quantity`, `unit_price`) VALUES
(1, 1001, 1, 1, 18000.00),
(2, 1001, 4, 1, 24000.00),
(3, 1002, 2, 1, 32000.00),
(4, 1003, 3, 2, 8000.00);

INSERT INTO `prescriptions` (`prescription_id`, `order_id`, `verified_by`, `patient_name`, `image_path`, `image_hash`, `is_duplicate`, `status`, `rejection_reason`, `verified_at`) VALUES
(501, 1001, NULL, 'Justin David', '/images/resep-demo.svg', 'demo-sha256-9a3f88c21d4b01e7f2a01b44c99e1102', 0, 'pending', NULL, NULL);

INSERT INTO `payments` (`payment_id`, `order_id`, `amount`, `payment_method`, `status`, `provider_reference`, `paid_at`) VALUES
(301, 1002, 42000.00, 'QRIS', 'paid', 'QRIS-20261008-1103', '2026-10-08 10:35:00');

COMMIT;
