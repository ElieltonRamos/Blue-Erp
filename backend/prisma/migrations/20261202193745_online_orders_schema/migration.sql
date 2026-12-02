/*
  Warnings:

  - A unique constraint covering the columns `[public_token]` on the table `orders` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `order_items` ADD COLUMN `selected_options` JSON NULL;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `accepted_at` DATETIME(3) NULL,
    ADD COLUMN `accepted_by_operator_id` INTEGER NULL,
    ADD COLUMN `cancel_reason` VARCHAR(255) NULL,
    ADD COLUMN `change_for` DECIMAL(10, 2) NULL,
    ADD COLUMN `customer_phone` VARCHAR(191) NULL,
    ADD COLUMN `delivery_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `online_status` ENUM('RECEIVED', 'PREPARING', 'OUT_FOR_DELIVERY', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELED') NULL,
    ADD COLUMN `payment_label` VARCHAR(191) NULL,
    ADD COLUMN `payment_method` ENUM('PIX', 'CARD', 'CASH') NULL,
    ADD COLUMN `public_token` VARCHAR(36) NULL,
    ADD COLUMN `subtotal` DECIMAL(10, 2) NULL,
    MODIFY `type` ENUM('DINE_IN', 'DELIVERY', 'PICKUP') NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `orders_public_token_key` ON `orders`(`public_token`);

-- CreateIndex
CREATE INDEX `orders_accepted_by_operator_id_idx` ON `orders`(`accepted_by_operator_id`);

-- CreateIndex
CREATE INDEX `orders_online_status_idx` ON `orders`(`online_status`);

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_accepted_by_operator_id_fkey` FOREIGN KEY (`accepted_by_operator_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
