-- Add phone field to profiles if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='profiles' AND column_name='phone') THEN
    ALTER TABLE profiles ADD COLUMN phone text;
  END IF;
END $$;

-- Add confirmation tracking fields to payment_receipts
ALTER TABLE payment_receipts 
ADD COLUMN IF NOT EXISTS confirmation_sent_at timestamptz,
ADD COLUMN IF NOT EXISTS notes text;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_payment_receipts_confirmation 
ON payment_receipts(confirmation_sent_at);

COMMENT ON COLUMN payment_receipts.confirmation_sent_at IS 'Timestamp when instant confirmation was sent to user';
COMMENT ON COLUMN payment_receipts.notes IS 'Additional notes about payment processing';