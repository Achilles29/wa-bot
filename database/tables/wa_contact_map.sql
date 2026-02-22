CREATE TABLE IF NOT EXISTS wa_contact_map (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  phone_number VARCHAR(30) NOT NULL,
  raw_id VARCHAR(100) NOT NULL,
  source VARCHAR(30) DEFAULT 'runtime',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_phone_raw (phone_number, raw_id),
  KEY idx_phone (phone_number),
  KEY idx_raw (raw_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
