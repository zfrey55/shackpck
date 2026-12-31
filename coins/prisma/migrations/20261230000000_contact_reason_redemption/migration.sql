-- Redemption card requests from /redeem are stored as ContactInquiry rows with reason REDEMPTION.
-- Additive and backward-compatible: code already deployed never writes this value.
ALTER TYPE "ContactReason" ADD VALUE 'REDEMPTION';
