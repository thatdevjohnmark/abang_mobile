-- Enable real-time for trips table to support passenger count updates
-- This allows all connected clients to receive real-time updates when passenger count changes

-- Add trips table to realtime publication if not already added
DO $$
BEGIN
    -- Check if trips table is already in the publication
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'trips'
    ) THEN
        -- Add trips table to realtime publication
        ALTER PUBLICATION supabase_realtime ADD TABLE public.trips;
        RAISE NOTICE 'Added trips table to supabase_realtime publication';
    ELSE
        RAISE NOTICE 'trips table is already in supabase_realtime publication';
    END IF;
END $$;

-- Verify the publication
SELECT 
    schemaname,
    tablename,
    pubname
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'trips';

-- Test real-time subscription (this will be handled by the React Native app)
-- The app will automatically receive updates when onboard_passengers changes
