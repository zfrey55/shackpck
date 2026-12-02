-- Buyback requests from /sell are stored as ContactInquiry rows with reason SELLING.
-- Additive and backward-compatible: code already deployed never writes this value.
ALTER TYPE "ContactReason" ADD VALUE 'SELLING';
