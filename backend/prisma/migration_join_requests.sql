-- Create enum for join request status
DO $$ BEGIN
  CREATE TYPE "OrgJoinRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Create join requests table
CREATE TABLE IF NOT EXISTS "organizer_board_join_requests" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "board_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "message" TEXT,
  "status" "OrgJoinRequestStatus" NOT NULL DEFAULT 'PENDING',
  "reviewed_by_id" TEXT,
  "reviewed_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT "organizer_board_join_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "organizer_board_join_requests_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE,
  CONSTRAINT "organizer_board_join_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "organizer_board_join_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id")
);

-- Unique constraint: one pending request per user per board
CREATE UNIQUE INDEX IF NOT EXISTS "organizer_board_join_requests_board_id_user_id_key" ON "organizer_board_join_requests"("board_id", "user_id");
CREATE INDEX IF NOT EXISTS "organizer_board_join_requests_board_id_idx" ON "organizer_board_join_requests"("board_id");
CREATE INDEX IF NOT EXISTS "organizer_board_join_requests_user_id_idx" ON "organizer_board_join_requests"("user_id");
