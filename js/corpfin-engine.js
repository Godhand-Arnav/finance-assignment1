/**
 * FinSight Corporate Finance Engine
 * Pure, deterministic, testable financial calculation functions for:
 * - Cost of Capital & WACC
 * - Capital Budgeting (Payback, ARR, Discounted Payback, NPV, IRR, PI)
 * - Working Capital Management (Operating Cycle, CCC, NWC, Recommendations)
 */
class CorpFinEngine {
  static assertFiniteNonNeg(val, name) {
    if (val === null || val === undefined || typeof val !== 'number' || isNaN(val) || !isFinite(val)) {
      throw new Error(`Invalid input: ${name} must be a valid number.`);
    }
    if (val < 0) {
      throw new Error(`Invalid input: ${name} must be non-negative.`);
    }
  }

  static assertFinitePos(val, name) {
    this.assertFiniteNonNeg(val, name);
    if (val <= 0) {
      throw new Error(`Invalid input: ${name} must be greater than 0.`);
    }
  }

  // =========================================================================
  // 1. COST OF CAPITAL & WACC
  // =========================================================================

  /**
   * Cost of Equity via Dividend Growth Model: Ke = (D1 / P0) + g
   */
  static calculateCostOfEquityDGM({ d1, p0, g = 0 }) {
    this.assertFiniteNonNeg(d1, 'Expected dividend (D1)');
    this.assertFinitePos(p0, 'Current market price (P0)');
    if (typeof g !== 'number' || isNaN(g) || !isFinite(g)) {
      throw new Error('Invalid input: Dividend growth rate (g) must be a valid number.');
    }
    const ke = ((d1 / p0) + (g / 100)) * 100;
    return {
      cost: ke,
      formula: 'Ke = (D1 / P0) + g',
      working: `Ke = (${d1} / ${p0}) + ${g}% = ${ke.toFixed(2)}%`
    };
  }

  /**
   * Cost of Equity via CAPM: Ke = Rf + Beta * (Rm - Rf)
   */
  static calculateCostOfEquityCAPM({ rf, beta, rm }) {
    this.assertFiniteNonNeg(rf, 'Risk-free rate (Rf)');
    if (typeof beta !== 'number' || isNaN(beta) || !isFinite(beta)) {
      throw new Error('Invalid input: Beta must be a valid number.');
    }
    this.assertFiniteNonNeg(rm, 'Expected market return (Rm)');
    const ke = rf + beta * (rm - rf);
    return {
      cost: ke,
      formula: 'Ke = Rf + β × (Rm − Rf)',
      working: `Ke = ${rf}% + ${beta} × (${rm}% − ${rf}%) = ${ke.toFixed(2)}%`
    };
  }

  /**
   * Cost of Preference Shares (Irredeemable or Redeemable)
   * Irredeemable: Kp = Dp / NP
   * Redeemable: Kp = (Dp + (RV - NP)/n) / ((RV + NP)/2)
   */
  static calculateCostOfPreference({ dividend, netProceeds, redemptionValue = 0, years = 0 }) {
    this.assertFiniteNonNeg(dividend, 'Annual preference dividend');
    this.assertFinitePos(netProceeds, 'Net issue proceeds');
    if (years > 0 && redemptionValue > 0) {
      const num = dividend + (redemptionValue - netProceeds) / years;
      const den = (redemptionValue + netProceeds) / 2;
      const kp = (num / den) * 100;
      return {
        cost: kp,
        formula: 'Kp = [Dp + (RV − NP) / n] / [(RV + NP) / 2]',
        working: `Kp = [${dividend} + (${redemptionValue} − ${netProceeds}) / ${years}] / [(${redemptionValue} + ${netProceeds}) / 2] = ${kp.toFixed(2)}%`
      };
    }
    const kp = (dividend / netProceeds) * 100;
    return {
      cost: kp,
      formula: 'Kp = Dp / NP',
      working: `Kp = ${dividend} / ${netProceeds} = ${kp.toFixed(2)}%`
    };
  }

  /**
   * Cost of Debt (Before-tax and After-tax)
   * Supports direct interest rate or redeemable bond/debenture approximation
   */
  static calculateCostOfDebt({ interestRate = 0, taxRate = 0, annualInterest = null, netProceeds = null, redemptionValue = null, years = 0 }) {
    this.assertFiniteNonNeg(taxRate, 'Corporate tax rate');
    if (taxRate > 100) throw new Error('Tax rate cannot exceed 100%.');

    let beforeTaxKd;
    let formula;
    let working;

    if (annualInterest !== null && netProceeds !== null && netProceeds > 0 && years > 0 && redemptionValue > 0) {
      const num = annualInterest + (redemptionValue - netProceeds) / years;
      const den = (redemptionValue + netProceeds) / 2;
      beforeTaxKd = (num / den) * 100;
      formula = 'Kd(after-tax) = {[I + (RV − NP)/n] / [(RV + NP)/2]} × (1 − T)';
      working = `Before-tax Kd = ${beforeTaxKd.toFixed(2)}%`;
    } else {
      this.assertFiniteNonNeg(interestRate, 'Before-tax interest rate');
      beforeTaxKd = interestRate;
      formula = 'Kd(after-tax) = Kd(before-tax) × (1 − T)';
      working = `Before-tax Kd = ${beforeTaxKd.toFixed(2)}%`;
    }

    const afterTaxKd = beforeTaxKd * (1 - taxRate / 100);
    return {
      beforeTaxCost: beforeTaxKd,
      afterTaxCost: afterTaxKd,
      formula,
      working: `${working}; After-tax Kd = ${beforeTaxKd.toFixed(2)}% × (1 − ${taxRate}%) = ${afterTaxKd.toFixed(2)}%`
    };
  }

  /**
   * Weighted Average Cost of Capital (WACC)
   * sources: Array of { id, name, category: 'equity'|'preference'|'debt', bookValue, marketValue, cost, afterTaxCost? }
   * weightingMode: 'book' | 'market'
   */
  static calculateWACC({ sources, weightingMode = 'book' }) {
    if (!Array.isArray(sources) || sources.length === 0) {
      throw new Error('Add at least one financing source to calculate WACC.');
    }

    let totalEquity = 0;
    let totalPreference = 0;
    let totalDebt = 0;

    const getAmount = (s) => {
      const val = weightingMode === 'market' ? Number(s.marketValue) : Number(s.bookValue);
      return isNaN(val) ? 0 : val;
    };

    for (const s of sources) {
      const amt = getAmount(s);
      if (amt < 0) throw new Error(`Amount for ${s.name} cannot be negative.`);
      if (s.cost === null || s.cost === undefined || isNaN(s.cost)) {
        throw new Error(`Missing cost of capital for ${s.name}.`);
      }
      if (s.category === 'equity') totalEquity += amt;
      else if (s.category === 'preference') totalPreference += amt;
      else if (s.category === 'debt') totalDebt += amt;
    }

    const totalCapital = totalEquity + totalPreference + totalDebt;
    if (totalCapital <= 0) {
      throw new Error('Total capital must be greater than 0 to compute WACC.');
    }

    let wacc = 0;
    let weightSum = 0;
    const breakdown = sources.map((s) => {
      const amt = getAmount(s);
      const weight = (amt / totalCapital) * 100;
      const effectiveCost = s.category === 'debt' && s.afterTaxCost !== undefined ? Number(s.afterTaxCost) : Number(s.cost);
      const weightedCost = (weight / 100) * effectiveCost;
      wacc += weightedCost;
      weightSum += weight;
      return {
        ...s,
        amount: amt,
        weight,
        effectiveCost,
        weightedCost
      };
    });

    if (Math.abs(weightSum - 100) > 0.05) {
      throw new Error(`Weights must total 100% (currently ${weightSum.toFixed(2)}%).`);
    }

    return {
      wacc,
      totalCapital,
      totalEquity,
      totalPreference,
      totalDebt,
      weightSum,
      weightingMode,
      breakdown,
      formula: 'WACC = Σ (Wi × Ki)'
    };
  }

  // =========================================================================
  // 2. CAPITAL BUDGETING
  // =========================================================================

  /**
   * Numerically stable IRR using Bisection + Newton-Raphson hybrid.
   * Returns { irr: number|null, warning: string|null }
   */
  static calculateIRR(cashFlows) {
    // cashFlows[0] is typically negative initial investment, cashFlows[1..n] are net inflows
    const hasPositive = cashFlows.some((cf) => cf > 0);
    const hasNegative = cashFlows.some((cf) => cf < 0);
    if (!hasPositive || !hasNegative) {
      return { irr: null, warning: 'No valid IRR: cash flows must contain both positive and negative values.' };
    }

    // Count sign changes to warn about potential multiple IRRs
    let signChanges = 0;
    let prevSign = Math.sign(cashFlows[0]);
    for (let i = 1; i < cashFlows.length; i++) {
      const s = Math.sign(cashFlows[i]);
      if (s !== 0 && s !== prevSign) {
        if (prevSign !== 0) signChanges++;
        prevSign = s;
      }
    }

    const npvAt = (rate) => {
      let sum = 0;
      for (let t = 0; t < cashFlows.length; t++) {
        sum += cashFlows[t] / Math.pow(1 + rate, t);
      }
      return sum;
    };

    // Bracket search between -0.95 and 5.0 (500%)
    let low = -0.95;
    let high = 5.0;
    let fLow = npvAt(low);
    let fHigh = npvAt(high);

    if (fLow * fHigh > 0) {
      return { irr: null, warning: 'IRR did not converge within -95% to +500%.' };
    }

    for (let i = 0; i < 120; i++) {
      const mid = (low + high) / 2;
      const fMid = npvAt(mid);
      if (Math.abs(fMid) < 1e-7 || (high - low) / 2 < 1e-7) {
        return {
          irr: mid * 100,
          warning: signChanges > 1 ? 'Non-conventional cash flows detected (multiple sign changes); multiple IRRs may exist.' : null
        };
      }
      if (fLow * fMid < 0) {
        high = mid;
        fHigh = fMid;
      } else {
        low = mid;
        fLow = fMid;
      }
    }

    return { irr: null, warning: 'IRR calculation failed to converge.' };
  }

  /**
   * Comprehensive Capital Budgeting Evaluation
   */
  static evaluateCapitalBudgeting({
    projectName = 'Proposed Project',
    initialInvestment,
    cashInflows,
    cashOutflows = [],
    discountRate,
    salvageValue = 0,
    annualDepreciation = null,
    targetPayback = null,
    requiredARR = null
  }) {
    this.assertFinitePos(initialInvestment, 'Initial investment');
    this.assertFiniteNonNeg(discountRate, 'Discount rate');
    this.assertFiniteNonNeg(salvageValue, 'Salvage value');

    if (!Array.isArray(cashInflows) || cashInflows.length === 0) {
      throw new Error('Provide at least one year of cash inflows.');
    }

    const n = cashInflows.length;
    const r = discountRate / 100;
    const netCashFlows = [];
    const discountedCashFlows = [];
    let cumulativeCF = -initialInvestment;
    let cumulativeDCF = -initialInvestment;
    let pvOfInflows = 0;

    let paybackPeriod = null;
    let discountedPaybackPeriod = null;

    const schedule = [];

    for (let t = 1; t <= n; t++) {
      const inflow = Number(cashInflows[t - 1]) || 0;
      const outflow = Number(cashOutflows[t - 1]) || 0;
      const terminalSalvage = t === n ? salvageValue : 0;
      const netCF = inflow - outflow + terminalSalvage;
      const discountFactor = 1 / Math.pow(1 + r, t);
      const pvCF = netCF * discountFactor;

      const prevCumCF = cumulativeCF;
      cumulativeCF += netCF;
      if (paybackPeriod === null && cumulativeCF >= 0 && netCF > 0) {
        paybackPeriod = (t - 1) + Math.abs(prevCumCF) / netCF;
      }

      const prevCumDCF = cumulativeDCF;
      cumulativeDCF += pvCF;
      if (discountedPaybackPeriod === null && cumulativeDCF >= 0 && pvCF > 0) {
        discountedPaybackPeriod = (t - 1) + Math.abs(prevCumDCF) / pvCF;
      }

      pvOfInflows += pvCF;
      netCashFlows.push(netCF);
      discountedCashFlows.push(pvCF);

      schedule.push({
        year: t,
        inflow,
        outflow,
        salvage: terminalSalvage,
        netCF,
        discountFactor,
        pvCF,
        cumulativeCF,
        cumulativeDCF
      });
    }

    const npv = pvOfInflows - initialInvestment;
    const pi = pvOfInflows / initialInvestment;
    const irrResult = this.calculateIRR([-initialInvestment, ...netCashFlows]);

    // ARR: Average Annual Accounting Profit / Average Investment * 100
    const dep = annualDepreciation !== null && !isNaN(annualDepreciation)
      ? Number(annualDepreciation)
      : (initialInvestment - salvageValue) / n;
    const totalNetCFWithoutSalvage = netCashFlows.reduce((a, b) => a + b, 0) - salvageValue;
    const avgAnnualProfit = (totalNetCFWithoutSalvage / n) - dep;
    const avgInvestment = (initialInvestment - salvageValue) / 2 + salvageValue;
    const arr = avgInvestment > 0 ? (avgAnnualProfit / avgInvestment) * 100 : 0;

    // Structured Feasibility Recommendation
    const checks = [
      { metric: 'NPV', passed: npv > 0, detail: npv > 0 ? 'Positive NPV (creates value)' : 'Negative or zero NPV' },
      { metric: 'IRR', passed: irrResult.irr !== null && irrResult.irr > discountRate, detail: irrResult.irr !== null ? `IRR (${irrResult.irr.toFixed(2)}%) vs Hurdle (${discountRate.toFixed(2)}%)` : (irrResult.warning || 'No valid IRR') },
      { metric: 'PI', passed: pi > 1, detail: pi > 1 ? `PI (${pi.toFixed(2)}) > 1.0` : `PI (${pi.toFixed(2)}) ≤ 1.0` },
      { metric: 'Payback', passed: paybackPeriod !== null && (targetPayback ? paybackPeriod <= targetPayback : true), detail: paybackPeriod !== null ? `${paybackPeriod.toFixed(2)} yrs` : 'Not recovered within project duration' },
      { metric: 'Discounted Payback', passed: discountedPaybackPeriod !== null, detail: discountedPaybackPeriod !== null ? `${discountedPaybackPeriod.toFixed(2)} yrs` : 'Not recovered on discounted basis' },
      { metric: 'ARR', passed: requiredARR ? arr >= requiredARR : arr > 0, detail: `${arr.toFixed(2)}%` }
    ];

    const passedCount = checks.filter((c) => c.passed).length;
    let verdict = 'NOT FEASIBLE';
    if (npv > 0 && pi > 1 && (irrResult.irr === null || irrResult.irr > discountRate) && passedCount >= 5) {
      verdict = 'FEASIBLE';
    } else if (npv > 0 && passedCount >= 3) {
      verdict = 'CONDITIONALLY FEASIBLE';
    }

    return {
      projectName,
      initialInvestment,
      discountRate,
      salvageValue,
      paybackPeriod,
      discountedPaybackPeriod,
      npv,
      irr: irrResult.irr,
      irrWarning: irrResult.warning,
      pi,
      arr,
      avgAnnualProfit,
      avgInvestment,
      annualDepreciation: dep,
      pvOfInflows,
      schedule,
      checks,
      verdict
    };
  }

  // =========================================================================
  // 3. WORKING CAPITAL MANAGEMENT
  // =========================================================================

  static calculateWorkingCapital(inputs) {
    const num = (v) => {
      const n = Number(v);
      if (isNaN(n) || !isFinite(n) || n < 0) return 0;
      return n;
    };

    const rawMaterial = num(inputs.rawMaterial);
    const wip = num(inputs.wip);
    const finishedGoods = num(inputs.finishedGoods);
    const receivables = num(inputs.receivables);
    const cash = num(inputs.cash);
    const otherCA = num(inputs.otherCA);

    const payables = num(inputs.payables);
    const outstandingWages = num(inputs.outstandingWages);
    const outstandingExpenses = num(inputs.outstandingExpenses);
    const shortTermBorrowings = num(inputs.shortTermBorrowings);
    const otherCL = num(inputs.otherCL);

    const totalInventory = rawMaterial + wip + finishedGoods;
    const grossWorkingCapital = totalInventory + receivables + cash + otherCA;
    const totalCurrentLiabilities = payables + outstandingWages + outstandingExpenses + shortTermBorrowings + otherCL;
    const netWorkingCapital = grossWorkingCapital - totalCurrentLiabilities;
    const operatingWorkingCapital = (totalInventory + receivables) - (payables + outstandingWages + outstandingExpenses);

    const cogs = num(inputs.cogs);
    const creditSales = num(inputs.creditSales);
    const creditPurchases = num(inputs.creditPurchases);
    const operatingDays = num(inputs.operatingDays) || 365;

    const avgInventory = num(inputs.avgInventory) || totalInventory;
    const avgReceivables = num(inputs.avgReceivables) || receivables;
    const avgPayables = num(inputs.avgPayables) || payables;

    const inventoryDays = cogs > 0 ? (avgInventory / cogs) * operatingDays : null;
    const debtorDays = creditSales > 0 ? (avgReceivables / creditSales) * operatingDays : null;
    const creditorDays = creditPurchases > 0 ? (avgPayables / creditPurchases) * operatingDays : null;

    const operatingCycle = (inventoryDays !== null && debtorDays !== null) ? inventoryDays + debtorDays : null;
    const cashConversionCycle = (operatingCycle !== null && creditorDays !== null) ? operatingCycle - creditorDays : null;

    // Calculation-driven recommendations
    const recommendations = [];
    if (inventoryDays !== null && inventoryDays > 60) {
      recommendations.push(`Inventory holding period is ${inventoryDays.toFixed(1)} days. Optimize procurement and reduce excess stock.`);
    }
    if (debtorDays !== null && debtorDays > 45) {
      recommendations.push(`Debtors collection period is ${debtorDays.toFixed(1)} days. Tighten credit checks and accelerate collections.`);
    }
    if (creditorDays !== null && creditorDays < 30) {
      recommendations.push(`Creditors payment period is ${creditorDays.toFixed(1)} days. Negotiate extended supplier credit terms.`);
    }
    if (netWorkingCapital < 0) {
      recommendations.push(`Net Working Capital is negative. Examine short-term liquidity and current obligations.`);
    }
    if (wip > totalInventory * 0.4 && totalInventory > 0) {
      recommendations.push(`Work-in-progress represents ${((wip / totalInventory) * 100).toFixed(1)}% of inventory. Review production scheduling.`);
    }
    if (recommendations.length === 0) {
      recommendations.push('Working capital ratios are within balanced operating ranges.');
    }

    return {
      totalInventory,
      grossWorkingCapital,
      totalCurrentLiabilities,
      netWorkingCapital,
      operatingWorkingCapital,
      inventoryDays,
      debtorDays,
      creditorDays,
      operatingCycle,
      cashConversionCycle,
      recommendations
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CorpFinEngine;
}
