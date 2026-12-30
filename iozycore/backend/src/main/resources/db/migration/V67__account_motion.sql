-- V67__account_motion.sql
-- "Less motion" follows the account, like the theme. NULL: never chosen on
-- the account, the client keeps what the device has.
ALTER TABLE account_preferences
    ADD COLUMN motion VARCHAR(16) CHECK (motion IN ('SYSTEM', 'REDUCED'));
