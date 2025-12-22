-- Migration: Add id_sequences table for safe incremental IDs
CREATE TABLE IF NOT EXISTS id_sequences (
    name VARCHAR(50) PRIMARY KEY,
    next_val INT NOT NULL
);

INSERT INTO id_sequences (name, next_val)
VALUES ('user', 1)
ON DUPLICATE KEY UPDATE next_val = id_sequences.next_val;
