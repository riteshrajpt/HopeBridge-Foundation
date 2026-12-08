import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import crypto from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function paiseToRupees(paise: number | bigint): number {
  return Number(paise) / 100;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function formatInrFromPaise(paise: number | bigint): string {
  const rupees = Number(paise) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatInr(rupees: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function getIndianFinancialYear(date = new Date()): string {
  const month = date.getMonth(); // 0 = Jan, 3 = Apr
  const year = date.getFullYear();
  const startYear = month >= 3 ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${endYearShort}`;
}

export function maskPan(pan?: string | null): string | null {
  if (!pan) return null;
  const clean = pan.trim().toUpperCase();
  if (clean.length !== 10) return null;
  return `${clean.slice(0, 2)}******${clean.slice(8)}`;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function hashIp(ip?: string | null): string {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY || "hopebridge-salt";
  return sha256Hex(`${salt}:${ip || "unknown"}`).slice(0, 24);
}

export function generateReceiptReference(): string {
  const year = new Date().getFullYear();
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `HBF-${year}-${random}`;
}

export function calculateProgressPercent(
  raisedPaise: number | bigint,
  goalPaise: number | bigint
): number {
  const goal = Number(goalPaise);
  if (goal <= 0) return 0;
  const pct = (Number(raisedPaise) / goal) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}
