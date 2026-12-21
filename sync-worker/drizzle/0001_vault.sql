CREATE TABLE IF NOT EXISTS saves (
  slot TEXT PRIMARY KEY CHECK (slot IN ('formal', 'practice')),
  revision INTEGER NOT NULL,
  ciphertext TEXT NOT NULL,
  updated INTEGER NOT NULL
);
