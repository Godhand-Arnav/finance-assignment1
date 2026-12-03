/**
 * FinSight Corporate Finance UI & Integration Controller
 * Connects CorpFinEngine + FinSightEngine to the Corporate Shell,
 * manages localStorage persistence, cross-module linking, and reporting.
 */
(function () {
  const STORAGE_KEY = 'finsight_corp_state';
  const fmt = (n) => (typeof FinSightEngine !== 'undefined' ? FinSightEngine.formatCurrency(n) : '₹' + Number(n).toLocaleString('en-IN'));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getDefaultState() {
    return {
      isSample: true,
      company: {
        name: 'Deccan Foods Pvt. Ltd.',
        sector: 'Food Manufacturing (Illustrative SME)',
        taxRate: 25
      },
      wacc: {
        weightingMode: 'book',
        sources: [
          { id: 'src-1', name: 'Equity Share Capital', category: 'equity', method: 'CAPM', bookValue: 3000000, marketValue: 3500000, cost: 14.5 },
          { id: 'src-2', name: 'Term Bank Loan', category: 'debt', method: 'After-tax Kd', bookValue: 2000000, marketValue: 2000000, cost: 10.0, afterTaxCost: 7.5 }
        ]
      },
      capbud: {
        projectName: 'Automated Packaging Machinery',
        initialInvestment: 1500000,
        duration: 5,
        cashInflows: [450000, 500000, 550000, 550000, 500000],
        cashOutflows: [50000, 50000, 60000, 60000, 70000],
        salvageValue: 150000,
        useLinkedWacc: true,
        manualDiscountRate: 12.0,
        targetPayback: 4.0,
        requiredARR: 15.0
      },
      wc: {
        rawMaterial: 400000,
        wip: 150000,
        finishedGoods: 350000,
        receivables: 750000,
        cash: 250000,
        otherCA: 100000,
        payables: 450000,
        outstandingWages: 120000,
        outstandingExpenses: 80000,
        shortTermBorrowings: 200000,
        otherCL: 50000,
        cogs: 4800000,
        creditSales: 7200000,
        creditPurchases: 3200000,
        operatingDays: 365
      },
      caseStudy: {
        initialInvestment: 5000000,
        equityFunding: 3000000,
        bankLoan: 2000000,
        annualRevenue: 8000000,
        annualOpex: 5500000,
        revenueGrowth: 10,
        proposedExpansion: 'Automated Packaging Machinery'
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      return { ...getDefaultState(), ...JSON.parse(raw) };
    } catch {
      return getDefaultState();
    }
  }

  let state = loadState();
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // Compute live linked metrics across modules
  function computeAll() {
    let waccRes = null;
    let waccErr = null;
    try {
      waccRes = CorpFinEngine.calculateWACC({
        sources: state.wacc.sources,
        weightingMode: state.wacc.weightingMode
      });
    } catch (e) {
      waccErr = e.message;
    }

    const effectiveDiscountRate = (state.capbud.useLinkedWacc && waccRes)
      ? Number(waccRes.wacc.toFixed(2))
      : Number(state.capbud.manualDiscountRate);

    let cbRes = null;
    let cbErr = null;
    try {
      cbRes = CorpFinEngine.evaluateCapitalBudgeting({
        projectName: state.capbud.projectName,
        initialInvestment: Number(state.capbud.initialInvestment),
        cashInflows: state.capbud.cashInflows.slice(0, state.capbud.duration),
        cashOutflows: state.capbud.cashOutflows.slice(0, state.capbud.duration),
        discountRate: effectiveDiscountRate,
        salvageValue: Number(state.capbud.salvageValue),
        targetPayback: Number(state.capbud.targetPayback),
        requiredARR: Number(state.capbud.requiredARR)
      });
    } catch (e) {
      cbErr = e.message;
    }

    const wcRes = CorpFinEngine.calculateWorkingCapital(state.wc);

    return { waccRes, waccErr, effectiveDiscountRate, cbRes, cbErr, wcRes };
  }

  // Navigation
  function switchModule(modId) {
    document.querySelectorAll('.corp-module').forEach((m) => m.classList.remove('active'));
    const target = document.getElementById(modId);
    if (target) target.classList.add('active');

    document.querySelectorAll('.corp-side-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.module === modId);
    });
    document.querySelectorAll('.corp-nav-btn').forEach((b) => {
      const match = b.dataset.module === modId ||
        (b.dataset.module === 'mod-tvm' && ['mod-tvm', 'mod-wacc', 'mod-capbud', 'mod-wc'].includes(modId));
      b.classList.toggle('active', match);
    });

    document.getElementById('corpSidebar')?.classList.remove('open');

    if (modId === 'mod-overview') renderOverview();
    if (modId === 'mod-wacc') renderWacc();
    if (modId === 'mod-capbud') renderCapBud();
    if (modId === 'mod-wc') renderWC();
    if (modId === 'mod-case') renderCaseStudy();
    if (modId === 'mod-reports') renderReports();
  }

  // =========================================================================
  // 1. OVERVIEW DASHBOARD
  // =========================================================================
  function renderOverview() {
    const { waccRes, cbRes, wcRes } = computeAll();
    const totalInv = state.caseStudy.initialInvestment + (wcRes.netWorkingCapital > 0 ? wcRes.netWorkingCapital : 0);
    const ebitda = state.caseStudy.annualRevenue - state.caseStudy.annualOpex;

    const el = document.getElementById('mod-overview');
    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Executive Dashboard</div>
          <h1 class="corp-title">${esc(state.company.name)} — Financial Overview</h1>
          <p class="corp-subtitle">Live consolidated metrics calculated from your Cost of Capital, Capital Budgeting, Working Capital, and Business Case Study modules. ${state.isSample ? '<span class="link-badge manual">Illustrative Sample Profile</span>' : ''}</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="corp-btn corp-btn-secondary corp-btn-sm" id="ovLoadSample">Load Sample Data</button>
          <button class="corp-btn corp-btn-secondary corp-btn-sm" id="ovResetBlank">Start Blank</button>
        </div>
      </div>

      <div class="corp-grid-4">
        <div class="corp-card">
          <div class="kpi-label">Total Investment Req.</div>
          <div class="kpi-value">${fmt(totalInv)}</div>
          <div class="kpi-sub">Initial CapEx + Net Working Capital</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">WACC (Hurdle Rate)</div>
          <div class="kpi-value">${waccRes ? waccRes.wacc.toFixed(2) + '%' : 'N/A'}</div>
          <div class="kpi-sub">${waccRes ? `${waccRes.weightingMode.toUpperCase()} value weighted` : 'Check financing sources'}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Active Project NPV</div>
          <div class="kpi-value ${cbRes && cbRes.npv >= 0 ? 'positive' : 'negative'}">${cbRes ? fmt(cbRes.npv) : 'N/A'}</div>
          <div class="kpi-sub">${cbRes ? `${esc(cbRes.projectName)} · ${cbRes.verdict}` : 'Configure Capital Budgeting'}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Cash Conversion Cycle</div>
          <div class="kpi-value">${wcRes.cashConversionCycle !== null ? wcRes.cashConversionCycle.toFixed(1) + ' days' : 'N/A'}</div>
          <div class="kpi-sub">Net WC: ${fmt(wcRes.netWorkingCapital)}</div>
        </div>
      </div>

      <div class="corp-grid-2">
        <div class="corp-card">
          <h3 class="corp-card-title">Capital Structure (Equity vs Debt)</h3>
          ${waccRes ? `
            <div style="margin-bottom:12px; font-size:13px; color:var(--text-secondary);">
              Total Capital: <strong>${fmt(waccRes.totalCapital)}</strong>
            </div>
            <div style="display:flex; height:24px; border-radius:6px; overflow:hidden; background:var(--surface-alt); margin-bottom:12px;">
              <div style="width:${(waccRes.totalEquity / waccRes.totalCapital * 100).toFixed(1)}%; background:var(--primary);" title="Equity"></div>
              <div style="width:${(waccRes.totalPreference / waccRes.totalCapital * 100).toFixed(1)}%; background:var(--warning);" title="Preference"></div>
              <div style="width:${(waccRes.totalDebt / waccRes.totalCapital * 100).toFixed(1)}%; background:var(--success);" title="Debt"></div>
            </div>
            <div style="display:flex; gap:16px; flex-wrap:wrap; font-size:12.5px;">
              <span><strong>Equity:</strong> ${fmt(waccRes.totalEquity)} (${(waccRes.totalEquity / waccRes.totalCapital * 100).toFixed(1)}%)</span>
              <span><strong>Preference:</strong> ${fmt(waccRes.totalPreference)} (${(waccRes.totalPreference / waccRes.totalCapital * 100).toFixed(1)}%)</span>
              <span><strong>Debt:</strong> ${fmt(waccRes.totalDebt)} (${(waccRes.totalDebt / waccRes.totalCapital * 100).toFixed(1)}%)</span>
            </div>
          ` : '<p class="corp-subtitle">Add valid financing sources in Cost of Capital.</p>'}
        </div>

        <div class="corp-card">
          <h3 class="corp-card-title">Revenue vs Operating Expenses (Annual)</h3>
          <div style="font-size:13px; margin-bottom:10px;">
            Projected Revenue: <strong>${fmt(state.caseStudy.annualRevenue)}</strong> · OpEx: <strong>${fmt(state.caseStudy.annualOpex)}</strong> · Operating Margin: <strong class="${ebitda >= 0 ? 'positive' : 'negative'}">${fmt(ebitda)}</strong>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div>
              <div style="font-size:12px; margin-bottom:2px;">Revenue</div>
              <div style="height:16px; width:100%; background:var(--primary); border-radius:4px;"></div>
            </div>
            <div>
              <div style="font-size:12px; margin-bottom:2px;">Operating Expenses</div>
              <div style="height:16px; width:${Math.min(100, (state.caseStudy.annualOpex / Math.max(1, state.caseStudy.annualRevenue)) * 100).toFixed(1)}%; background:var(--warning); border-radius:4px;"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="corp-card">
        <h3 class="corp-card-title">Quick Module Navigation</h3>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button class="corp-btn corp-btn-primary" data-jump="mod-tvm">Open TVM Calculators (7 Modules)</button>
          <button class="corp-btn corp-btn-secondary" data-jump="mod-wacc">Configure Cost of Capital &amp; WACC</button>
          <button class="corp-btn corp-btn-secondary" data-jump="mod-capbud">Evaluate Capital Budgeting</button>
          <button class="corp-btn corp-btn-secondary" data-jump="mod-wc">Estimate Working Capital</button>
          <button class="corp-btn corp-btn-secondary" data-jump="mod-case">Deccan Foods Case Study</button>
          <button class="corp-btn corp-btn-secondary" data-jump="mod-reports">Generate Financial Report</button>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => switchModule(b.dataset.jump)));
    document.getElementById('ovLoadSample').addEventListener('click', () => {
      state = getDefaultState();
      saveState();
      renderOverview();
    });
    document.getElementById('ovResetBlank').addEventListener('click', () => {
      state.isSample = false;
      state.company.name = 'New Business Project';
      state.wacc.sources = [{ id: 'src-1', name: 'Equity Capital', category: 'equity', method: 'Manual', bookValue: 1000000, marketValue: 1000000, cost: 12 }];
      state.capbud.initialInvestment = 500000;
      state.capbud.cashInflows = [150000, 150000, 150000, 150000, 150000];
      state.capbud.cashOutflows = [0, 0, 0, 0, 0];
      saveState();
      renderOverview();
    });
  }

  // =========================================================================
  // 2. COST OF CAPITAL & WACC
  // =========================================================================
  function renderWacc() {
    const { waccRes, waccErr } = computeAll();
    const el = document.getElementById('mod-wacc');

    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Module 02 · Financing</div>
          <h1 class="corp-title">Cost of Capital &amp; WACC</h1>
          <p class="corp-subtitle">Classify Equity, Preference, and Debt sources, compute component costs (DGM, CAPM, After-tax Kd), and calculate Weighted Average Cost of Capital.</p>
        </div>
        <div class="corp-field" style="min-width:180px;">
          <label for="waccWeightMode">Weighting Basis</label>
          <select id="waccWeightMode">
            <option value="book" ${state.wacc.weightingMode === 'book' ? 'selected' : ''}>Book Value Weights</option>
            <option value="market" ${state.wacc.weightingMode === 'market' ? 'selected' : ''}>Market Value Weights</option>
          </select>
        </div>
      </div>

      ${waccErr ? `<div class="corp-alert corp-alert-danger">${esc(waccErr)}</div>` : ''}

      ${waccRes ? `
      <div class="corp-grid-4">
        <div class="corp-card">
          <div class="kpi-label">Final WACC</div>
          <div class="kpi-value positive">${waccRes.wacc.toFixed(2)}%</div>
          <div class="kpi-sub">Formula: ${waccRes.formula}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Total Equity</div>
          <div class="kpi-value">${fmt(waccRes.totalEquity)}</div>
          <div class="kpi-sub">${((waccRes.totalEquity / waccRes.totalCapital) * 100).toFixed(1)}% weight</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Total Preference</div>
          <div class="kpi-value">${fmt(waccRes.totalPreference)}</div>
          <div class="kpi-sub">${((waccRes.totalPreference / waccRes.totalCapital) * 100).toFixed(1)}% weight</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Total Debt</div>
          <div class="kpi-value">${fmt(waccRes.totalDebt)}</div>
          <div class="kpi-sub">${((waccRes.totalDebt / waccRes.totalCapital) * 100).toFixed(1)}% weight</div>
        </div>
      </div>` : ''}

      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">Financing Sources</h3>
        <div class="corp-table-wrap">
          <table class="corp-table">
            <thead>
              <tr>
                <th>Source Name</th>
                <th>Category</th>
                <th class="num">Book Value (₹)</th>
                <th class="num">Market Value (₹)</th>
                <th class="num">Weight</th>
                <th class="num">Effective Cost</th>
                <th class="num">Weighted Cost</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${(waccRes ? waccRes.breakdown : state.wacc.sources).map((s, idx) => `
                <tr>
                  <td><strong>${esc(s.name)}</strong><br><span style="font-size:11px; color:var(--text-secondary);">${esc(s.method || '')}</span></td>
                  <td>${esc(s.category.toUpperCase())}</td>
                  <td class="num">${fmt(s.bookValue)}</td>
                  <td class="num">${fmt(s.marketValue)}</td>
                  <td class="num">${s.weight !== undefined ? s.weight.toFixed(2) + '%' : '-'}</td>
                  <td class="num">${s.effectiveCost !== undefined ? s.effectiveCost.toFixed(2) + '%' : Number(s.cost).toFixed(2) + '%'}</td>
                  <td class="num">${s.weightedCost !== undefined ? s.weightedCost.toFixed(2) + '%' : '-'}</td>
                  <td><button class="corp-btn corp-btn-danger corp-btn-sm" data-del-src="${idx}">Remove</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="corp-card">
        <h3 class="corp-card-title">Add Financing Source</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="srcName">Source Name</label>
            <input id="srcName" type="text" placeholder="e.g. Debentures / Retained Earnings">
          </div>
          <div class="corp-field">
            <label for="srcCat">Category</label>
            <select id="srcCat">
              <option value="equity">Equity (Shares / Retained Earnings)</option>
              <option value="preference">Preference Shares</option>
              <option value="debt">Debt (Loan / Debentures / Bonds)</option>
            </select>
          </div>
          <div class="corp-field">
            <label for="srcBook">Book Value (₹)</label>
            <input id="srcBook" type="number" value="1000000" min="0">
          </div>
          <div class="corp-field">
            <label for="srcMarket">Market Value (₹)</label>
            <input id="srcMarket" type="number" value="1000000" min="0">
          </div>
          <div class="corp-field">
            <label for="srcCost">Before-Tax / Component Cost (%)</label>
            <input id="srcCost" type="number" step="0.1" value="12" min="0">
          </div>
          <div class="corp-field">
            <label for="srcTax">Tax Rate (%) — for Debt</label>
            <input id="srcTax" type="number" step="0.1" value="${state.company.taxRate}" min="0" max="100">
          </div>
        </div>
        <button class="corp-btn corp-btn-primary" id="addSourceBtn">Add Financing Source</button>
      </div>
    `;

    document.getElementById('waccWeightMode').addEventListener('change', (e) => {
      state.wacc.weightingMode = e.target.value;
      saveState();
      renderWacc();
    });

    el.querySelectorAll('[data-del-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wacc.sources.splice(Number(btn.dataset.delSrc), 1);
        saveState();
        renderWacc();
      });
    });

    document.getElementById('addSourceBtn').addEventListener('click', () => {
      const name = document.getElementById('srcName').value.trim() || 'New Financing Source';
      const category = document.getElementById('srcCat').value;
      const bookValue = Number(document.getElementById('srcBook').value) || 0;
      const marketValue = Number(document.getElementById('srcMarket').value) || 0;
      const cost = Number(document.getElementById('srcCost').value) || 0;
      const taxRate = Number(document.getElementById('srcTax').value) || 0;

      const entry = {
        id: 'src-' + Date.now(),
        name,
        category,
        method: category === 'debt' ? `After-tax (${taxRate}% tax)` : 'Direct Cost',
        bookValue,
        marketValue,
        cost
      };
      if (category === 'debt') {
        entry.afterTaxCost = CorpFinEngine.calculateCostOfDebt({ interestRate: cost, taxRate }).afterTaxCost;
      }
      state.wacc.sources.push(entry);
      saveState();
      renderWacc();
    });
  }

  // =========================================================================
  // 3. CAPITAL BUDGETING
  // =========================================================================
  function renderCapBud() {
    const { waccRes, effectiveDiscountRate, cbRes, cbErr } = computeAll();
    const el = document.getElementById('mod-capbud');
    const dur = state.capbud.duration;

    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Module 03 · Investment Appraisal</div>
          <h1 class="corp-title">Capital Budgeting</h1>
          <p class="corp-subtitle">Evaluate investments using Payback, ARR, Discounted Payback, NPV, IRR, and Profitability Index.</p>
        </div>
        <div>
          <span class="link-badge ${state.capbud.useLinkedWacc && waccRes ? '' : 'manual'}">
            ${state.capbud.useLinkedWacc && waccRes ? `Linked to WACC (${effectiveDiscountRate}%)` : `Manual Discount Rate (${effectiveDiscountRate}%)`}
          </span>
        </div>
      </div>

      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">Project Inputs</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="cbName">Project Name</label>
            <input id="cbName" type="text" value="${esc(state.capbud.projectName)}">
          </div>
          <div class="corp-field">
            <label for="cbInit">Initial Investment (₹)</label>
            <input id="cbInit" type="number" value="${state.capbud.initialInvestment}" min="1">
          </div>
          <div class="corp-field">
            <label for="cbDur">Duration (Years, 1–10)</label>
            <input id="cbDur" type="number" value="${dur}" min="1" max="10">
          </div>
          <div class="corp-field">
            <label for="cbSalvage">Salvage Value (₹)</label>
            <input id="cbSalvage" type="number" value="${state.capbud.salvageValue}" min="0">
          </div>
          <div class="corp-field">
            <label for="cbRateMode">Discount Rate Source</label>
            <select id="cbRateMode">
              <option value="linked" ${state.capbud.useLinkedWacc ? 'selected' : ''}>Link to WACC (${waccRes ? waccRes.wacc.toFixed(2) + '%' : 'N/A'})</option>
              <option value="manual" ${!state.capbud.useLinkedWacc ? 'selected' : ''}>Manual Override</option>
            </select>
          </div>
          <div class="corp-field">
            <label for="cbManualRate">Manual Discount Rate (%)</label>
            <input id="cbManualRate" type="number" step="0.1" value="${state.capbud.manualDiscountRate}" ${state.capbud.useLinkedWacc ? 'disabled' : ''}>
          </div>
        </div>

        <div class="corp-table-wrap" style="margin-bottom:14px;">
          <table class="corp-table">
            <thead>
              <tr>
                <th>Year</th>
                <th class="num">Cash Inflow (₹)</th>
                <th class="num">Cash Outflow (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${Array.from({ length: dur }, (_, i) => `
                <tr>
                  <td>Year ${i + 1}</td>
                  <td class="num"><input type="number" class="cb-inflow" data-yr="${i}" value="${state.capbud.cashInflows[i] ?? 0}" style="width:140px; text-align:right;"></td>
                  <td class="num"><input type="number" class="cb-outflow" data-yr="${i}" value="${state.capbud.cashOutflows[i] ?? 0}" style="width:140px; text-align:right;"></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <button class="corp-btn corp-btn-primary" id="cbRecalcBtn">Calculate &amp; Save Project</button>
      </div>

      ${cbErr ? `<div class="corp-alert corp-alert-danger">${esc(cbErr)}</div>` : ''}

      ${cbRes ? `
      <div class="corp-grid-3">
        <div class="corp-card">
          <div class="kpi-label">Net Present Value (NPV)</div>
          <div class="kpi-value ${cbRes.npv >= 0 ? 'positive' : 'negative'}">${fmt(cbRes.npv)}</div>
          <div class="kpi-sub">Discounted at ${cbRes.discountRate.toFixed(2)}%</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Internal Rate of Return (IRR)</div>
          <div class="kpi-value">${cbRes.irr !== null ? cbRes.irr.toFixed(2) + '%' : 'N/A'}</div>
          <div class="kpi-sub">${cbRes.irrWarning ? esc(cbRes.irrWarning) : `Hurdle: ${cbRes.discountRate.toFixed(2)}%`}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Profitability Index (PI)</div>
          <div class="kpi-value ${cbRes.pi > 1 ? 'positive' : 'negative'}">${cbRes.pi.toFixed(2)}</div>
          <div class="kpi-sub">PV of Inflows: ${fmt(cbRes.pvOfInflows)}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Payback Period</div>
          <div class="kpi-value">${cbRes.paybackPeriod !== null ? cbRes.paybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</div>
          <div class="kpi-sub">Target: ${state.capbud.targetPayback} yrs</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Discounted Payback</div>
          <div class="kpi-value">${cbRes.discountedPaybackPeriod !== null ? cbRes.discountedPaybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</div>
          <div class="kpi-sub">Time-value adjusted</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Accounting Rate of Return</div>
          <div class="kpi-value">${cbRes.arr.toFixed(2)}%</div>
          <div class="kpi-sub">Avg Investment: ${fmt(cbRes.avgInvestment)}</div>
        </div>
      </div>

      <div class="corp-alert ${cbRes.verdict === 'FEASIBLE' ? 'corp-alert-success' : cbRes.verdict === 'CONDITIONALLY FEASIBLE' ? 'corp-alert-warning' : 'corp-alert-danger'}">
        <strong>Feasibility Verdict: ${cbRes.verdict}</strong>
        <ul style="margin:8px 0 0 18px; padding:0;">
          ${cbRes.checks.map((c) => `<li><strong>${c.metric}:</strong> ${c.passed ? 'PASS' : 'FAIL'} — ${esc(c.detail)}</li>`).join('')}
        </ul>
      </div>

      <div class="corp-card">
        <h3 class="corp-card-title">Cash Flow &amp; Discounting Schedule</h3>
        <div class="corp-table-wrap">
          <table class="corp-table">
            <thead>
              <tr>
                <th>Year</th>
                <th class="num">Net Cash Flow</th>
                <th class="num">Discount Factor</th>
                <th class="num">Present Value</th>
                <th class="num">Cumulative CF</th>
                <th class="num">Cumulative DCF</th>
              </tr>
            </thead>
            <tbody>
              ${cbRes.schedule.map((r) => `
                <tr>
                  <td>Year ${r.year}</td>
                  <td class="num">${fmt(r.netCF)}</td>
                  <td class="num">${r.discountFactor.toFixed(4)}</td>
                  <td class="num">${fmt(r.pvCF)}</td>
                  <td class="num">${fmt(r.cumulativeCF)}</td>
                  <td class="num">${fmt(r.cumulativeDCF)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}
    `;

    document.getElementById('cbRecalcBtn').addEventListener('click', () => {
      state.capbud.projectName = document.getElementById('cbName').value.trim() || 'Proposed Project';
      state.capbud.initialInvestment = Number(document.getElementById('cbInit').value) || 0;
      state.capbud.duration = Math.min(10, Math.max(1, Number(document.getElementById('cbDur').value) || 5));
      state.capbud.salvageValue = Number(document.getElementById('cbSalvage').value) || 0;
      state.capbud.useLinkedWacc = document.getElementById('cbRateMode').value === 'linked';
      state.capbud.manualDiscountRate = Number(document.getElementById('cbManualRate').value) || 0;

      document.querySelectorAll('.cb-inflow').forEach((inp) => {
        state.capbud.cashInflows[Number(inp.dataset.yr)] = Number(inp.value) || 0;
      });
      document.querySelectorAll('.cb-outflow').forEach((inp) => {
        state.capbud.cashOutflows[Number(inp.dataset.yr)] = Number(inp.value) || 0;
      });

      saveState();
      renderCapBud();
    });
  }

  // =========================================================================
  // 4. WORKING CAPITAL MANAGEMENT
  // =========================================================================
  function renderWC() {
    const { wcRes } = computeAll();
    const el = document.getElementById('mod-wc');

    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Module 04 · Liquidity &amp; Operations</div>
          <h1 class="corp-title">Working Capital Management</h1>
          <p class="corp-subtitle">Estimate Gross &amp; Net Working Capital, Operating Cycle, Cash Conversion Cycle, and calculation-driven optimization actions.</p>
        </div>
      </div>

      <div class="corp-grid-4">
        <div class="corp-card">
          <div class="kpi-label">Net Working Capital</div>
          <div class="kpi-value ${wcRes.netWorkingCapital >= 0 ? 'positive' : 'negative'}">${fmt(wcRes.netWorkingCapital)}</div>
          <div class="kpi-sub">Gross CA: ${fmt(wcRes.grossWorkingCapital)}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Operating Cycle</div>
          <div class="kpi-value">${wcRes.operatingCycle !== null ? wcRes.operatingCycle.toFixed(1) + ' days' : 'N/A'}</div>
          <div class="kpi-sub">Inv (${wcRes.inventoryDays !== null ? wcRes.inventoryDays.toFixed(1) : '-'}) + Debtors (${wcRes.debtorDays !== null ? wcRes.debtorDays.toFixed(1) : '-'})</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Cash Conversion Cycle</div>
          <div class="kpi-value">${wcRes.cashConversionCycle !== null ? wcRes.cashConversionCycle.toFixed(1) + ' days' : 'N/A'}</div>
          <div class="kpi-sub">Creditor Days: ${wcRes.creditorDays !== null ? wcRes.creditorDays.toFixed(1) : '-'}</div>
        </div>
        <div class="corp-card">
          <div class="kpi-label">Operating WC</div>
          <div class="kpi-value">${fmt(wcRes.operatingWorkingCapital)}</div>
          <div class="kpi-sub">Total CL: ${fmt(wcRes.totalCurrentLiabilities)}</div>
        </div>
      </div>

      <div class="corp-grid-2">
        <div class="corp-card">
          <h3 class="corp-card-title">Current Assets &amp; Liabilities (₹)</h3>
          <div class="corp-form-grid">
            <div class="corp-field"><label>Raw Material</label><input class="wc-inp" data-k="rawMaterial" type="number" value="${state.wc.rawMaterial}"></div>
            <div class="corp-field"><label>Work-in-Progress</label><input class="wc-inp" data-k="wip" type="number" value="${state.wc.wip}"></div>
            <div class="corp-field"><label>Finished Goods</label><input class="wc-inp" data-k="finishedGoods" type="number" value="${state.wc.finishedGoods}"></div>
            <div class="corp-field"><label>Trade Receivables</label><input class="wc-inp" data-k="receivables" type="number" value="${state.wc.receivables}"></div>
            <div class="corp-field"><label>Cash &amp; Bank</label><input class="wc-inp" data-k="cash" type="number" value="${state.wc.cash}"></div>
            <div class="corp-field"><label>Trade Payables</label><input class="wc-inp" data-k="payables" type="number" value="${state.wc.payables}"></div>
            <div class="corp-field"><label>Outstanding Wages</label><input class="wc-inp" data-k="outstandingWages" type="number" value="${state.wc.outstandingWages}"></div>
            <div class="corp-field"><label>Short-Term Borrowings</label><input class="wc-inp" data-k="shortTermBorrowings" type="number" value="${state.wc.shortTermBorrowings}"></div>
          </div>
        </div>

        <div class="corp-card">
          <h3 class="corp-card-title">Annual Operating Denominators</h3>
          <div class="corp-form-grid">
            <div class="corp-field"><label>Cost of Goods Sold (COGS) (₹)</label><input class="wc-inp" data-k="cogs" type="number" value="${state.wc.cogs}"></div>
            <div class="corp-field"><label>Annual Credit Sales (₹)</label><input class="wc-inp" data-k="creditSales" type="number" value="${state.wc.creditSales}"></div>
            <div class="corp-field"><label>Annual Credit Purchases (₹)</label><input class="wc-inp" data-k="creditPurchases" type="number" value="${state.wc.creditPurchases}"></div>
            <div class="corp-field"><label>Operating Days / Year</label><input class="wc-inp" data-k="operatingDays" type="number" value="${state.wc.operatingDays}"></div>
          </div>
          <button class="corp-btn corp-btn-primary" id="wcSaveBtn">Update Working Capital</button>
        </div>
      </div>

      <div class="corp-alert corp-alert-info">
        <strong>Optimization Recommendations (Based on Your Inputs):</strong>
        <ul style="margin:8px 0 0 18px; padding:0;">
          ${wcRes.recommendations.map((r) => `<li>${esc(r)}</li>`).join('')}
        </ul>
      </div>
    `;

    document.getElementById('wcSaveBtn').addEventListener('click', () => {
      document.querySelectorAll('.wc-inp').forEach((inp) => {
        state.wc[inp.dataset.k] = Number(inp.value) || 0;
      });
      saveState();
      renderWC();
    });
  }

  // =========================================================================
  // 5. BUSINESS CASE STUDY — DECCAN FOODS PVT. LTD.
  // =========================================================================
  function renderCaseStudy() {
    const { waccRes, cbRes, wcRes } = computeAll();
    const cs = state.caseStudy;
    const profit = cs.annualRevenue - cs.annualOpex;
    const el = document.getElementById('mod-case');

    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Module 05 · Integrated SME Case Study</div>
          <h1 class="corp-title">Deccan Foods Pvt. Ltd.</h1>
          <p class="corp-subtitle">Illustrative Indian food manufacturing SME planning expansion. All figures below are editable illustrative assumptions, not audited financial statements.</p>
        </div>
      </div>

      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">Editable Business Assumptions</h3>
        <div class="corp-form-grid">
          <div class="corp-field"><label>Initial Business Investment (₹)</label><input class="cs-inp" data-k="initialInvestment" type="number" value="${cs.initialInvestment}"></div>
          <div class="corp-field"><label>Equity Funding (₹)</label><input class="cs-inp" data-k="equityFunding" type="number" value="${cs.equityFunding}"></div>
          <div class="corp-field"><label>Bank Loan (₹)</label><input class="cs-inp" data-k="bankLoan" type="number" value="${cs.bankLoan}"></div>
          <div class="corp-field"><label>Annual Revenue (₹)</label><input class="cs-inp" data-k="annualRevenue" type="number" value="${cs.annualRevenue}"></div>
          <div class="corp-field"><label>Annual Operating Expenses (₹)</label><input class="cs-inp" data-k="annualOpex" type="number" value="${cs.annualOpex}"></div>
          <div class="corp-field"><label>Proposed Expansion</label><input class="cs-inp" data-k="proposedExpansion" type="text" value="${esc(cs.proposedExpansion)}"></div>
        </div>
        <button class="corp-btn corp-btn-primary" id="csSaveBtn">Update Case Study</button>
      </div>

      <div class="corp-grid-2">
        <div class="corp-card">
          <h3 class="corp-card-title">1. Capital-Raising &amp; Financing Mix</h3>
          <p class="corp-subtitle" style="margin-bottom:10px;">Total Initial Capital: <strong>${fmt(cs.equityFunding + cs.bankLoan)}</strong> (Equity: ${fmt(cs.equityFunding)} / Debt: ${fmt(cs.bankLoan)}). Linked WACC: <strong>${waccRes ? waccRes.wacc.toFixed(2) + '%' : 'N/A'}</strong>.</p>
          <p class="corp-subtitle">Projected Annual Operating Profit (EBITDA): <strong class="${profit >= 0 ? 'positive' : 'negative'}">${fmt(profit)}</strong>. Working Capital Cycle: <strong>${wcRes.cashConversionCycle !== null ? wcRes.cashConversionCycle.toFixed(1) + ' days' : 'N/A'}</strong>.</p>
        </div>
        <div class="corp-card">
          <h3 class="corp-card-title">2. CapEx Decision: ${esc(cs.proposedExpansion)}</h3>
          ${cbRes ? `
            <p class="corp-subtitle">Evaluated using the shared Capital Budgeting Engine at ${cbRes.discountRate.toFixed(2)}%:</p>
            <ul style="font-size:13px; margin:8px 0 0 18px;">
              <li><strong>NPV:</strong> ${fmt(cbRes.npv)}</li>
              <li><strong>IRR:</strong> ${cbRes.irr !== null ? cbRes.irr.toFixed(2) + '%' : 'N/A'}</li>
              <li><strong>Payback:</strong> ${cbRes.paybackPeriod !== null ? cbRes.paybackPeriod.toFixed(2) + ' yrs' : 'Not recovered'}</li>
              <li><strong>Verdict:</strong> ${cbRes.verdict}</li>
            </ul>
          ` : '<p class="corp-subtitle">Configure Capital Budgeting to view CapEx appraisal.</p>'}
        </div>
      </div>

      <div class="corp-card">
        <h3 class="corp-card-title">3. Sustainability &amp; Responsible Business Practices</h3>
        <div class="corp-table-wrap">
          <table class="corp-table">
            <thead>
              <tr>
                <th>Proposed Action</th>
                <th>Business Benefit</th>
                <th>Sustainability Benefit</th>
                <th>Measurable KPI</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Energy-efficient packaging machinery</td>
                <td>Reduces unit electricity cost by 12–18%</td>
                <td>Lowers Scope 2 carbon emissions</td>
                <td>kWh per 1,000 units packed</td>
              </tr>
              <tr>
                <td>Recyclable &amp; reduced-gauge packaging</td>
                <td>Cuts raw material packaging spend</td>
                <td>Reduces plastic landfill waste</td>
                <td>% recyclable packaging by weight</td>
              </tr>
              <tr>
                <td>Local supplier development &amp; fair labor</td>
                <td>Shortens lead times &amp; stabilizes supply</td>
                <td>Supports local SMEs &amp; worker safety</td>
                <td>% local sourcing; Lost-Time Injury Rate</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('csSaveBtn').addEventListener('click', () => {
      document.querySelectorAll('.cs-inp').forEach((inp) => {
        const k = inp.dataset.k;
        state.caseStudy[k] = k === 'proposedExpansion' ? inp.value : (Number(inp.value) || 0);
      });
      saveState();
      renderCaseStudy();
    });
  }

  // =========================================================================
  // 6. FINANCIAL REPORTS
  // =========================================================================
  function renderReports() {
    const { waccRes, cbRes, wcRes } = computeAll();
    const cs = state.caseStudy;
    const el = document.getElementById('mod-reports');

    el.innerHTML = `
      <div class="corp-page-header no-print">
        <div>
          <div class="corp-kicker">Module 06 · Consolidated Output</div>
          <h1 class="corp-title">Financial Analysis Report</h1>
          <p class="corp-subtitle">Print-friendly consolidated report reflecting your live saved calculations.</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="corp-btn corp-btn-primary" id="repPrintBtn">Print / Save as PDF</button>
          <button class="corp-btn corp-btn-secondary" id="repCsvBtn">Export CSV</button>
        </div>
      </div>

      <div class="corp-card" style="margin-bottom:16px;">
        <h2 style="margin:0 0 6px;">${esc(state.company.name)} — Consolidated Financial Report</h2>
        <p class="corp-subtitle">Generated on ${new Date().toLocaleDateString('en-IN')} · ${state.isSample ? 'Illustrative Assumptions' : 'User Saved Data'}</p>
      </div>

      <div class="corp-grid-2">
        <div class="corp-card">
          <h3 class="corp-card-title">1. Funding &amp; Cost of Capital</h3>
          <p style="font-size:13px;">WACC: <strong>${waccRes ? waccRes.wacc.toFixed(2) + '%' : 'N/A'}</strong> (${state.wacc.weightingMode} value)</p>
          <p style="font-size:13px;">Total Capital: <strong>${waccRes ? fmt(waccRes.totalCapital) : 'N/A'}</strong></p>
        </div>
        <div class="corp-card">
          <h3 class="corp-card-title">2. Capital Budgeting (${cbRes ? esc(cbRes.projectName) : 'N/A'})</h3>
          <p style="font-size:13px;">NPV: <strong>${cbRes ? fmt(cbRes.npv) : 'N/A'}</strong> · IRR: <strong>${cbRes && cbRes.irr !== null ? cbRes.irr.toFixed(2) + '%' : 'N/A'}</strong> · PI: <strong>${cbRes ? cbRes.pi.toFixed(2) : 'N/A'}</strong></p>
          <p style="font-size:13px;">Verdict: <strong>${cbRes ? cbRes.verdict : 'N/A'}</strong></p>
        </div>
        <div class="corp-card">
          <h3 class="corp-card-title">3. Working Capital</h3>
          <p style="font-size:13px;">Net Working Capital: <strong>${fmt(wcRes.netWorkingCapital)}</strong></p>
          <p style="font-size:13px;">Cash Conversion Cycle: <strong>${wcRes.cashConversionCycle !== null ? wcRes.cashConversionCycle.toFixed(1) + ' days' : 'N/A'}</strong></p>
        </div>
        <div class="corp-card">
          <h3 class="corp-card-title">4. Revenue &amp; OpEx Projection</h3>
          <p style="font-size:13px;">Annual Revenue: <strong>${fmt(cs.annualRevenue)}</strong> · OpEx: <strong>${fmt(cs.annualOpex)}</strong></p>
          <p style="font-size:13px;">Projected Operating Profit: <strong>${fmt(cs.annualRevenue - cs.annualOpex)}</strong></p>
        </div>
      </div>
    `;

    document.getElementById('repPrintBtn').addEventListener('click', () => window.print());
    document.getElementById('repCsvBtn').addEventListener('click', () => {
      const rows = [
        ['Section', 'Metric', 'Value'],
        ['Company', 'Name', state.company.name],
        ['WACC', 'Weighted Average Cost of Capital', waccRes ? waccRes.wacc.toFixed(2) + '%' : 'N/A'],
        ['Capital Budgeting', 'NPV', cbRes ? cbRes.npv.toFixed(2) : 'N/A'],
        ['Capital Budgeting', 'IRR', cbRes && cbRes.irr !== null ? cbRes.irr.toFixed(2) + '%' : 'N/A'],
        ['Working Capital', 'Net Working Capital', wcRes.netWorkingCapital.toFixed(2)],
        ['Working Capital', 'Cash Conversion Cycle (days)', wcRes.cashConversionCycle !== null ? wcRes.cashConversionCycle.toFixed(1) : 'N/A']
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'FinSight_Report.csv';
      a.click();
    });
  }

  // =========================================================================
  // INIT & GLOBAL HANDLERS
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.corp-nav-btn, .corp-side-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchModule(btn.dataset.module));
    });

    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      document.getElementById('corpSidebar')?.classList.toggle('open');
    });

    document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'FinSight_Backup.json';
      a.click();
    });

    document.getElementById('importJsonInput')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          state = { ...getDefaultState(), ...parsed };
          saveState();
          renderOverview();
          alert('Project backup imported successfully.');
        } catch {
          alert('Invalid JSON backup file.');
        }
      };
      reader.readAsText(file);
    });

    renderOverview();
  });
})();
