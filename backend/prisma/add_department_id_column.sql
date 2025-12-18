-- Migration: Add department_id column to payment_requests table
-- This migration is safe to run multiple times (idempotent)

-- Add department_id column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'payment_requests' 
        AND column_name = 'department_id'
    ) THEN
        ALTER TABLE payment_requests 
        ADD COLUMN department_id UUID;
        
        -- Add foreign key constraint
        ALTER TABLE payment_requests
        ADD CONSTRAINT payment_requests_department_id_fkey 
        FOREIGN KEY (department_id) 
        REFERENCES departments(id) 
        ON DELETE SET NULL;
        
        -- Add index for performance
        CREATE INDEX IF NOT EXISTS idx_payment_requests_department_id 
        ON payment_requests(department_id);
        
        RAISE NOTICE 'Column department_id added successfully';
    ELSE
        RAISE NOTICE 'Column department_id already exists';
    END IF;
END $$;

