-- CreateTable
CREATE TABLE "japtalk_messages" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "japtalk_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "japtalk_messages_thread_id_created_at_idx" ON "japtalk_messages"("thread_id", "created_at");

-- AddForeignKey
ALTER TABLE "japtalk_messages" ADD CONSTRAINT "japtalk_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
