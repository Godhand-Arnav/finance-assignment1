const assert = require('assert');
const CorpFinEngine = require('../js/corpfin-engine');

function runCorpFinTests() {
  console.log('Running CorpFinEngine Tests...');

  // 1. Cost of Equity (DGM & CAPM)
  const dgm = CorpFinEngine.calculateCostOfEquityDGM({ d1: 5, p0: 100, g: 5 });
  assert(Math.abs(dgm.cost - 10) < 0.01, 'DGM Ke should be 10%');

  const capm = CorpFinEngine.calculateCostOfEquityCAPM({ rf: 6, beta: 1.2, rm: 14 });
  assert(Math.abs(capm.cost - 15.6) < 0.01, 'CAPM Ke should be 15.6%');

  // 2. Cost of Preference
  const kpIrred = CorpFinEngine.calculateCostOfPreference({ dividend: 10, netProceeds: 100 });
  assert(Math.abs(kpIrred.cost - 10) < 0.01, 'Irredeemable Kp should be 10%');

  const kpRed = CorpFinEngine.calculateCostOfPreference({ dividend: 10, netProceeds: 95, redemptionValue: 105, years: 5 });
  assert(Math.abs(kpRed.cost - 12) < 0.01, 'Redeemable Kp should be 12%');

  // 3. Cost of Debt
  const kd = CorpFinEngine.calculateCostOfDebt({ interestRate: 10, taxRate: 30 });
  assert(Math.abs(kd.afterTaxCost - 7) < 0.01, 'After-tax Kd should be 7%');

  // 4. WACC
  const wacc = CorpFinEngine.calculateWACC({
    weightingMode: 'book',
    sources: [
      { id: '1', name: 'Equity', category: 'equity', bookValue: 3000000, marketValue: 3000000, cost: 14 },
      { id: '2', name: 'Bank Loan', category: 'debt', bookValue: 2000000, marketValue: 2000000, cost: 10, afterTaxCost: 7 }
    ]
  });
  // (0.6 * 14) + (0.4 * 7) = 8.4 + 2.8 = 11.2%
  assert(Math.abs(wacc.wacc - 11.2) < 0.01, 'WACC should be 11.2%');
  assert.strictEqual(wacc.totalEquity, 3000000);
  assert.strictEqual(wacc.totalDebt, 2000000);

  // 5. Capital Budgeting
  const cb = CorpFinEngine.evaluateCapitalBudgeting({
    projectName: 'Packaging Machine',
    initialInvestment: 1000000,
    cashInflows: [350000, 400000, 450000, 400000],
    discountRate: 10,
    salvageValue: 100000
  });
  assert(cb.npv > 0, 'NPV should be positive');
  assert(cb.pi > 1, 'PI should be > 1');
  assert(cb.irr !== null && cb.irr > 10, 'IRR should be > 10%');
  assert(cb.paybackPeriod !== null && cb.paybackPeriod < 3, 'Payback should be < 3 years');
  assert.strictEqual(cb.verdict, 'FEASIBLE');

  // 5b. Unrecoverable project & No IRR
  const badCb = CorpFinEngine.evaluateCapitalBudgeting({
    projectName: 'Unrecoverable',
    initialInvestment: 1000000,
    cashInflows: [100000, 100000],
    discountRate: 10
  });
  assert.strictEqual(badCb.paybackPeriod, null, 'Payback should be null when unrecovered');
  assert(badCb.npv < 0, 'NPV should be negative');

  const noIrr = CorpFinEngine.calculateIRR([100, 200, 300]);
  assert.strictEqual(noIrr.irr, null, 'All positive cash flows should have no IRR');

  // 6. Working Capital
  const wc = CorpFinEngine.calculateWorkingCapital({
    rawMaterial: 400000,
    wip: 200000,
    finishedGoods: 400000,
    receivables: 800000,
    cash: 200000,
    payables: 500000,
    cogs: 5000000,
    creditSales: 8000000,
    creditPurchases: 3000000,
    operatingDays: 365
  });
  assert.strictEqual(wc.grossWorkingCapital, 2000000);
  assert.strictEqual(wc.netWorkingCapital, 1500000);
  assert(Math.abs(wc.inventoryDays - 73) < 0.1, 'Inventory days should be 73');
  assert(Math.abs(wc.debtorDays - 36.5) < 0.1, 'Debtor days should be 36.5');
  assert(Math.abs(wc.creditorDays - 60.83) < 0.1, 'Creditor days should be ~60.83');
  assert(Math.abs(wc.cashConversionCycle - 48.67) < 0.1, 'CCC should be ~48.67');

  console.log('All CorpFinEngine tests passed!');
}

runCorpFinTests();
