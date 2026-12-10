-- CreateTable
CREATE TABLE "cultoSection" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "duration" TEXT,
    "order" INTEGER NOT NULL,

    CONSTRAINT "cultoSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cultoActivity" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "sectionId" TEXT NOT NULL,

    CONSTRAINT "cultoActivity_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "cultoActivity" ADD CONSTRAINT "cultoActivity_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "cultoSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
