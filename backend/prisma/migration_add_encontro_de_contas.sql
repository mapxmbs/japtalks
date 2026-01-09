-- Migration: Adicionar ENCONTRO_DE_CONTAS ao enum PaymentMethod
-- Data: 2024

-- Adicionar novo valor ao enum PaymentMethod
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'ENCONTRO_DE_CONTAS';
