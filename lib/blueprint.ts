export interface BudgetCategory {
  name: string;
  bucket: 'Wealth & Protection' | 'Essential Living' | 'Discretionary';
  account: string;
  cap: number;
  isTransfer?: boolean;
}

export const MONTHLY_SALARY = 35000;

export const BLUEPRINT_CATEGORIES: BudgetCategory[] = [
  { name: 'Emergency Fund Vault (HDFC Transfer)', bucket: 'Wealth & Protection', account: 'HDFC Vault', cap: 18000, isTransfer: true },
  { name: 'Health Insurance Reserve (Self + Mother)', bucket: 'Wealth & Protection', account: 'HDFC Insurance', cap: 2200, isTransfer: true },
  { name: 'Family Support (Mother / Mudila)', bucket: 'Essential Living', account: 'SBI Operating', cap: 4500 },
  { name: 'India Post / Dept & Recurring Bills', bucket: 'Essential Living', account: 'SBI Operating', cap: 3000 },
  { name: 'Electricity, Internet & Mobile', bucket: 'Essential Living', account: 'SBI Operating', cap: 1000 },
  { name: 'Groceries, Dairy & Fruits', bucket: 'Essential Living', account: 'SBI Operating', cap: 2500 },
  { name: 'Fuel, Parking & Local Commute', bucket: 'Essential Living', account: 'SBI Operating', cap: 800 },
  { name: 'Routine Medical & Pharmacy', bucket: 'Essential Living', account: 'SBI Operating', cap: 700 },
  { name: 'Food Delivery, Tiffins & Tea/Snacks', bucket: 'Discretionary', account: 'SBI Operating', cap: 1200 },
  { name: 'Shopping, Apparel & Personal Care', bucket: 'Discretionary', account: 'SBI Operating', cap: 600 },
  { name: 'Small Daily UPI Cushion (<₹500)', bucket: 'Discretionary', account: 'SBI Operating', cap: 500 },
];

export const WEEKLY_SBI_TARGETS = [
  { week: 'Week 1 (Days 1–7)', target: 8300, note: 'After ₹20,200 HDFC transfer + fixed bills' },
  { week: 'Week 2 (Days 8–14)', target: 4800, note: 'Mid-month check' },
  { week: 'Week 3 (Days 15–21)', target: 2400, note: 'Groceries & daily routine' },
  { week: 'Week 4 (Days 22–31)', target: 600, note: 'End-of-month safety floor' },
];