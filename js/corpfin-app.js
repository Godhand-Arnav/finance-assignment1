/**
 * Financial Dashboard on Business Financials
 * 3-Tab Interactive Application:
 *   1. Estimation of Cost of Capital
 *   2. Capital Budgeting
 *   3. Working Capital Estimation
 */
(function () {
  const fmt = (n) => (typeof FinSightEngine !== 'undefined' ? FinSightEngine.formatCurrency(n) : '₹' + Number(n).toLocaleString('en-IN'));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function switchTab(modId) {
    document.querySelectorAll('.corp-module').forEach((m) => m.classList.remove('active'));
    document.getElementById(modId)?.classList.add('active');
    document.querySelectorAll('.corp-nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.module === modId);
    });
  }

  // =========================================================================
  // TAB 1: ESTIMATION OF COST OF CAPITAL
  // =========================================================================
  let waccSources = [
    { name: 'Equity Shares', category: 'Equity', amount: 3000000, cost: 14.0 },
    { name: 'Preference Shares', category: 'Preference', amount: 1000000, cost: 10.0 },
    { name: 'Debentures (After-Tax)', category: 'Debt', amount: 2000000, cost: 7.5 }
  ];

  function renderWaccTab() {
    const el = document.getElementById('mod-wacc');
    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Tab 01</div>
          <h1 class="corp-title">Estimation of Cost of Capital</h1>
          <p class="corp-subtitle">Calculate Cost of Equity (Ke), Cost of Preference Shares (Kp), Cost of Debt (Kd), and Weighted Average Cost of Capital (WACC) with step-by-step substitution.</p>
        </div>
      </div>

      <!-- A. Cost of Equity (Ke) -->
      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">1. Cost of Equity (Ke)</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="keMethod">Calculation Method</label>
            <select id="keMethod">
              <option value="dgm">Dividend Growth Method: Ke = [D0(1+g)/P0] + g</option>
              <option value="nogrowth">No-Growth Method: Ke = (D / P0) × 100</option>
              <option value="capm">CAPM Method: Ke = Rf + β(Rm − Rf)</option>
            </select>
          </div>
        </div>
        <div id="keInputs" class="corp-form-grid"></div>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <button class="corp-btn corp-btn-primary" id="keCalcBtn">Calculate Ke</button>
          <button class="corp-btn corp-btn-secondary" id="keResetBtn">Reset</button>
        </div>
        <div id="keOut"></div>
      </div>

      <!-- B. Cost of Preference Shares (Kp) -->
      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">2. Cost of Preference Shares (Kp)</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="kpMethod">Preference Share Type</label>
            <select id="kpMethod">
              <option value="irred">Irredeemable: Kp = (Annual Dividend / Net Proceeds) × 100</option>
              <option value="red">Redeemable: Kp = [Dp + (RV−NP)/n] / [(RV+NP)/2] × 100</option>
            </select>
          </div>
        </div>
        <div id="kpInputs" class="corp-form-grid"></div>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <button class="corp-btn corp-btn-primary" id="kpCalcBtn">Calculate Kp</button>
          <button class="corp-btn corp-btn-secondary" id="kpResetBtn">Reset</button>
        </div>
        <div id="kpOut"></div>
      </div>

      <!-- C. Cost of Debt (Kd) -->
      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">3. Cost of Debt (Kd)</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="kdMethod">Debt Type</label>
            <select id="kdMethod">
              <option value="irred">Irredeemable Debt</option>
              <option value="red">Redeemable Debt</option>
            </select>
          </div>
        </div>
        <div id="kdInputs" class="corp-form-grid"></div>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <button class="corp-btn corp-btn-primary" id="kdCalcBtn">Calculate Kd</button>
          <button class="corp-btn corp-btn-secondary" id="kdResetBtn">Reset</button>
        </div>
        <div id="kdOut"></div>
      </div>

      <!-- D. WACC -->
      <div class="corp-card">
        <h3 class="corp-card-title">4. Weighted Average Cost of Capital (WACC)</h3>
        <div class="corp-form-grid">
          <div class="corp-field">
            <label for="waccSrcName">Source of Capital</label>
            <select id="waccSrcName">
              <option value="Equity Shares">Equity Shares</option>
              <option value="Retained Earnings">Retained Earnings</option>
              <option value="Preference Shares">Preference Shares</option>
              <option value="Bank Loans">Bank Loans</option>
              <option value="Debentures">Debentures</option>
              <option value="Bonds">Bonds</option>
            </select>
          </div>
          <div class="corp-field">
            <label for="waccSrcCat">Category</label>
            <select id="waccSrcCat">
              <option value="Equity">Equity</option>
              <option value="Preference">Preference</option>
              <option value="Debt">Debt</option>
            </select>
          </div>
          <div class="corp-field">
            <label for="waccSrcAmt">Amount Invested (₹)</label>
            <input id="waccSrcAmt" type="number" min="0" value="1000000">
          </div>
          <div class="corp-field">
            <label for="waccSrcCost">Cost of Capital (%)</label>
            <input id="waccSrcCost" type="number" step="0.01" min="0" value="12">
          </div>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:16px;">
          <button class="corp-btn corp-btn-primary" id="waccAddBtn">Add Source</button>
          <button class="corp-btn corp-btn-secondary" id="waccResetBtn">Reset Sources</button>
        </div>
        <div id="waccTableOut"></div>
      </div>
    `;

    // Wire Ke
    const renderKeInputs = () => {
      const m = document.getElementById('keMethod').value;
      const box = document.getElementById('keInputs');
      if (m === 'dgm') {
        box.innerHTML = `
          <div class="corp-field"><label>Current Market Price P0 (₹)</label><input id="keP0" type="number" min="0.01" value="100"></div>
          <div class="corp-field"><label>Last Dividend Paid D0 (₹)</label><input id="keD0" type="number" min="0" value="8"></div>
          <div class="corp-field"><label>Expected Growth Rate g (%)</label><input id="keG" type="number" step="0.1" value="5"></div>
        `;
      } else if (m === 'nogrowth') {
        box.innerHTML = `
          <div class="corp-field"><label>Annual Dividend per Share D (₹)</label><input id="keD" type="number" min="0" value="10"></div>
          <div class="corp-field"><label>Current Market Price P0 (₹)</label><input id="keP0" type="number" min="0.01" value="100"></div>
        `;
      } else {
        box.innerHTML = `
          <div class="corp-field"><label>Risk-Free Rate Rf (%)</label><input id="keRf" type="number" step="0.1" min="0" value="6.5"></div>
          <div class="corp-field"><label>Expected Market Return Rm (%)</label><input id="keRm" type="number" step="0.1" min="0" value="14"></div>
          <div class="corp-field"><label>Beta (β)</label><input id="keBeta" type="number" step="0.05" value="1.2"></div>
        `;
      }
    };
    document.getElementById('keMethod').addEventListener('change', renderKeInputs);
    renderKeInputs();

    document.getElementById('keCalcBtn').addEventListener('click', () => {
      const m = document.getElementById('keMethod').value;
      const out = document.getElementById('keOut');
      try {
        if (m === 'dgm') {
          const p0 = Number(document.getElementById('keP0').value);
          const d0 = Number(document.getElementById('keD0').value);
          const g = Number(document.getElementById('keG').value);
          if (p0 <= 0 || d0 < 0 || isNaN(g)) throw new Error('Enter valid P0 > 0, D0 ≥ 0, and growth rate g.');
          const d1 = d0 * (1 + g / 100);
          const ke = (d1 / p0 + g / 100) * 100;
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Formula:</strong> Ke = [D0 × (1 + g) / P0] + g<br>
            <strong>Substitution:</strong> [${d0} × (1 + ${g / 100}) / ${p0}] + ${g / 100} = ${ke.toFixed(2)}%<br>
            <strong>Result:</strong> Cost of Equity (Ke) = <strong>${ke.toFixed(2)}%</strong> — Minimum return required by equity shareholders.
          </div>`;
        } else if (m === 'nogrowth') {
          const d = Number(document.getElementById('keD').value);
          const p0 = Number(document.getElementById('keP0').value);
          if (p0 <= 0 || d < 0) throw new Error('Enter valid D ≥ 0 and P0 > 0.');
          const ke = (d / p0) * 100;
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Formula:</strong> Ke = (D / P0) × 100<br>
            <strong>Substitution:</strong> (${d} / ${p0}) × 100 = ${ke.toFixed(2)}%<br>
            <strong>Result:</strong> Cost of Equity (Ke) = <strong>${ke.toFixed(2)}%</strong>
          </div>`;
        } else {
          const rf = Number(document.getElementById('keRf').value);
          const rm = Number(document.getElementById('keRm').value);
          const beta = Number(document.getElementById('keBeta').value);
          const res = CorpFinEngine.calculateCostOfEquityCAPM({ rf, beta, rm });
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Formula:</strong> ${res.formula}<br>
            <strong>Substitution:</strong> ${res.working}<br>
            <strong>Result:</strong> Cost of Equity (Ke) = <strong>${res.cost.toFixed(2)}%</strong>
          </div>`;
        }
      } catch (e) {
        out.innerHTML = `<div class="corp-alert corp-alert-danger">${esc(e.message)}</div>`;
      }
    });
    document.getElementById('keResetBtn').addEventListener('click', () => { renderKeInputs(); document.getElementById('keOut').innerHTML = ''; });

    // Wire Kp
    const renderKpInputs = () => {
      const m = document.getElementById('kpMethod').value;
      const box = document.getElementById('kpInputs');
      if (m === 'irred') {
        box.innerHTML = `
          <div class="corp-field"><label>Face Value (₹)</label><input id="kpFV" type="number" min="1" value="100"></div>
          <div class="corp-field"><label>Preference Dividend Rate (%)</label><input id="kpRate" type="number" step="0.1" min="0" value="10"></div>
          <div class="corp-field"><label>Issue Price (₹)</label><input id="kpIssue" type="number" min="1" value="100"></div>
          <div class="corp-field"><label>Issue Expenses (₹)</label><input id="kpExp" type="number" min="0" value="5"></div>
        `;
      } else {
        box.innerHTML = `
          <div class="corp-field"><label>Annual Preference Dividend (₹)</label><input id="kpDiv" type="number" min="0" value="10"></div>
          <div class="corp-field"><label>Redemption Value (₹)</label><input id="kpRV" type="number" min="1" value="105"></div>
          <div class="corp-field"><label>Net Proceeds (₹)</label><input id="kpNP" type="number" min="1" value="95"></div>
          <div class="corp-field"><label>Years to Redemption (n)</label><input id="kpYrs" type="number" min="1" value="5"></div>
        `;
      }
    };
    document.getElementById('kpMethod').addEventListener('change', renderKpInputs);
    renderKpInputs();

    document.getElementById('kpCalcBtn').addEventListener('click', () => {
      const m = document.getElementById('kpMethod').value;
      const out = document.getElementById('kpOut');
      try {
        if (m === 'irred') {
          const fv = Number(document.getElementById('kpFV').value);
          const rate = Number(document.getElementById('kpRate').value);
          const issue = Number(document.getElementById('kpIssue').value);
          const exp = Number(document.getElementById('kpExp').value);
          const div = fv * (rate / 100);
          const np = issue - exp;
          const res = CorpFinEngine.calculateCostOfPreference({ dividend: div, netProceeds: np });
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Annual Dividend:</strong> ${fmt(div)} · <strong>Net Proceeds:</strong> ${fmt(np)}<br>
            <strong>Formula:</strong> ${res.formula}<br>
            <strong>Substitution:</strong> (${div} / ${np}) × 100 = <strong>${res.cost.toFixed(2)}%</strong>
          </div>`;
        } else {
          const div = Number(document.getElementById('kpDiv').value);
          const rv = Number(document.getElementById('kpRV').value);
          const np = Number(document.getElementById('kpNP').value);
          const yrs = Number(document.getElementById('kpYrs').value);
          const res = CorpFinEngine.calculateCostOfPreference({ dividend: div, netProceeds: np, redemptionValue: rv, years: yrs });
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Formula:</strong> ${res.formula}<br>
            <strong>Substitution:</strong> ${res.working}<br>
            <strong>Result:</strong> Cost of Preference (Kp) = <strong>${res.cost.toFixed(2)}%</strong>
          </div>`;
        }
      } catch (e) {
        out.innerHTML = `<div class="corp-alert corp-alert-danger">${esc(e.message)}</div>`;
      }
    });
    document.getElementById('kpResetBtn').addEventListener('click', () => { renderKpInputs(); document.getElementById('kpOut').innerHTML = ''; });

    // Wire Kd
    const renderKdInputs = () => {
      const m = document.getElementById('kdMethod').value;
      const box = document.getElementById('kdInputs');
      if (m === 'irred') {
        box.innerHTML = `
          <div class="corp-field"><label>Face Value (₹)</label><input id="kdFV" type="number" min="1" value="100"></div>
          <div class="corp-field"><label>Interest Rate (%)</label><input id="kdRate" type="number" step="0.1" min="0" value="10"></div>
          <div class="corp-field"><label>Issue Price (₹)</label><input id="kdIssue" type="number" min="1" value="100"></div>
          <div class="corp-field"><label>Issue Expenses (₹)</label><input id="kdExp" type="number" min="0" value="2"></div>
          <div class="corp-field"><label>Corporate Tax Rate (%)</label><input id="kdTax" type="number" step="0.1" min="0" max="100" value="25"></div>
        `;
      } else {
        box.innerHTML = `
          <div class="corp-field"><label>Annual Interest (₹)</label><input id="kdInt" type="number" min="0" value="10"></div>
          <div class="corp-field"><label>Redemption Value (₹)</label><input id="kdRV" type="number" min="1" value="105"></div>
          <div class="corp-field"><label>Net Proceeds (₹)</label><input id="kdNP" type="number" min="1" value="95"></div>
          <div class="corp-field"><label>Years to Redemption (n)</label><input id="kdYrs" type="number" min="1" value="5"></div>
          <div class="corp-field"><label>Corporate Tax Rate (%)</label><input id="kdTax" type="number" step="0.1" min="0" max="100" value="25"></div>
        `;
      }
    };
    document.getElementById('kdMethod').addEventListener('change', renderKdInputs);
    renderKdInputs();

    document.getElementById('kdCalcBtn').addEventListener('click', () => {
      const m = document.getElementById('kdMethod').value;
      const out = document.getElementById('kdOut');
      try {
        const taxRate = Number(document.getElementById('kdTax').value);
        if (m === 'irred') {
          const fv = Number(document.getElementById('kdFV').value);
          const rate = Number(document.getElementById('kdRate').value);
          const issue = Number(document.getElementById('kdIssue').value);
          const exp = Number(document.getElementById('kdExp').value);
          const interest = fv * (rate / 100);
          const np = issue - exp;
          if (np <= 0) throw new Error('Net proceeds must be greater than 0.');
          const beforeTax = (interest / np) * 100;
          const afterTax = beforeTax * (1 - taxRate / 100);
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Annual Interest:</strong> ${fmt(interest)} · <strong>Net Proceeds:</strong> ${fmt(np)}<br>
            <strong>Before-Tax Kd:</strong> (${interest} / ${np}) × 100 = <strong>${beforeTax.toFixed(2)}%</strong><br>
            <strong>After-Tax Kd:</strong> ${beforeTax.toFixed(2)}% × (1 − ${taxRate / 100}) = <strong>${afterTax.toFixed(2)}%</strong>
          </div>`;
        } else {
          const annualInterest = Number(document.getElementById('kdInt').value);
          const rv = Number(document.getElementById('kdRV').value);
          const np = Number(document.getElementById('kdNP').value);
          const yrs = Number(document.getElementById('kdYrs').value);
          if (np <= 0 || yrs <= 0) throw new Error('Net proceeds and years must be greater than 0.');
          const beforeTax = ((annualInterest + (rv - np) / yrs) / ((rv + np) / 2)) * 100;
          const afterTax = ((annualInterest * (1 - taxRate / 100) + (rv - np) / yrs) / ((rv + np) / 2)) * 100;
          out.innerHTML = `<div class="corp-alert corp-alert-success">
            <strong>Before-Tax Kd:</strong> <strong>${beforeTax.toFixed(2)}%</strong><br>
            <strong>After-Tax Kd:</strong> <strong>${afterTax.toFixed(2)}%</strong> (reflecting ${taxRate}% tax shield on interest)
          </div>`;
        }
      } catch (e) {
        out.innerHTML = `<div class="corp-alert corp-alert-danger">${esc(e.message)}</div>`;
      }
    });
    document.getElementById('kdResetBtn').addEventListener('click', () => { renderKdInputs(); document.getElementById('kdOut').innerHTML = ''; });

    // Wire WACC Table
    const renderWaccTable = () => {
      const box = document.getElementById('waccTableOut');
      const total = waccSources.reduce((s, x) => s + x.amount, 0);
      if (total <= 0) {
        box.innerHTML = '<div class="corp-alert corp-alert-warning">Add at least one financing source with a positive amount.</div>';
        return;
      }
      let wacc = 0;
      const rows = waccSources.map((s, idx) => {
        const w = (s.amount / total) * 100;
        const wc = (w / 100) * s.cost;
        wacc += wc;
        return `<tr>
          <td><strong>${esc(s.name)}</strong> (${esc(s.category)})</td>
          <td class="num">${fmt(s.amount)}</td>
          <td class="num">${w.toFixed(2)}%</td>
          <td class="num">${s.cost.toFixed(2)}%</td>
          <td class="num">${wc.toFixed(2)}%</td>
          <td><button class="corp-btn corp-btn-danger corp-btn-sm" data-rm="${idx}">Remove</button></td>
        </tr>`;
      }).join('');

      box.innerHTML = `
        <div class="corp-alert corp-alert-info" style="font-size:15px;">
          <strong>Overall WACC = ${wacc.toFixed(2)}%</strong> · Total Capital = ${fmt(total)}
        </div>
        <div class="corp-table-wrap">
          <table class="corp-table">
            <thead><tr><th>Source of Capital</th><th class="num">Amount</th><th class="num">Weight</th><th class="num">Cost</th><th class="num">Weighted Cost</th><th>Action</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
      box.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
        waccSources.splice(Number(b.dataset.rm), 1);
        renderWaccTable();
      }));
    };
    renderWaccTable();

    document.getElementById('waccAddBtn').addEventListener('click', () => {
      const name = document.getElementById('waccSrcName').value;
      const category = document.getElementById('waccSrcCat').value;
      const amount = Number(document.getElementById('waccSrcAmt').value);
      const cost = Number(document.getElementById('waccSrcCost').value);
      if (amount <= 0 || cost < 0 || isNaN(amount) || isNaN(cost)) {
        alert('Enter a positive amount and non-negative cost.');
        return;
      }
      waccSources.push({ name, category, amount, cost });
      renderWaccTable();
    });
    document.getElementById('waccResetBtn').addEventListener('click', () => {
      waccSources = [];
      renderWaccTable();
    });
  }

  // =========================================================================
  // TAB 2: CAPITAL BUDGETING
  // =========================================================================
  function renderCapBudTab() {
    const el = document.getElementById('mod-capbud');
    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Tab 02</div>
          <h1 class="corp-title">Capital Budgeting</h1>
          <p class="corp-subtitle">Evaluate an investment project using Payback Period, Discounted Payback Period, ARR, NPV, IRR, and Profitability Index.</p>
        </div>
      </div>

      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">Project Inputs</h3>
        <div class="corp-form-grid">
          <div class="corp-field"><label>Project Name</label><input id="cbName" type="text" value="Machinery Expansion"></div>
          <div class="corp-field"><label>Initial Investment (₹)</label><input id="cbInit" type="number" min="1" value="1000000"></div>
          <div class="corp-field"><label>Project Life (Years)</label><input id="cbLife" type="number" min="1" max="15" value="4"></div>
          <div class="corp-field"><label>Discount Rate / Required Return (%)</label><input id="cbRate" type="number" step="0.1" min="0" value="10"></div>
          <div class="corp-field"><label>Scrap Value (₹)</label><input id="cbScrap" type="number" min="0" value="100000"></div>
          <div class="corp-field"><label>Avg Annual Accounting Profit (₹)</label><input id="cbProfit" type="number" value="180000"></div>
          <div class="corp-field"><label>Max Acceptable Payback (Years)</label><input id="cbMaxPB" type="number" step="0.1" min="0.1" value="3.5"></div>
          <div class="corp-field"><label>Target ARR (%)</label><input id="cbTargetARR" type="number" step="0.1" min="0" value="15"></div>
        </div>
        <div id="cbCashFlowsBox" class="corp-form-grid"></div>
        <div style="display:flex; gap:8px;">
          <button class="corp-btn corp-btn-primary" id="cbCalcBtn">Calculate All 6 Techniques</button>
          <button class="corp-btn corp-btn-secondary" id="cbResetBtn">Reset</button>
        </div>
      </div>
      <div id="cbOut"></div>
    `;

    const renderCFInputs = () => {
      const life = Math.min(15, Math.max(1, parseInt(document.getElementById('cbLife').value, 10) || 4));
      const box = document.getElementById('cbCashFlowsBox');
      box.innerHTML = Array.from({ length: life }, (_, i) => `
        <div class="corp-field">
          <label>Year ${i + 1} Cash Inflow (₹)</label>
          <input class="cb-cf" type="number" value="${350000 + i * 25000}">
        </div>
      `).join('');
    };
    document.getElementById('cbLife').addEventListener('change', renderCFInputs);
    renderCFInputs();

    document.getElementById('cbCalcBtn').addEventListener('click', () => {
      const out = document.getElementById('cbOut');
      try {
        const name = document.getElementById('cbName').value.trim() || 'Project';
        const init = Number(document.getElementById('cbInit').value);
        const rate = Number(document.getElementById('cbRate').value);
        const scrap = Number(document.getElementById('cbScrap').value) || 0;
        const avgProfit = Number(document.getElementById('cbProfit').value);
        const maxPB = Number(document.getElementById('cbMaxPB').value);
        const targetARR = Number(document.getElementById('cbTargetARR').value);
        const inflows = Array.from(document.querySelectorAll('.cb-cf')).map((x) => Number(x.value));

        if (init <= 0) throw new Error('Initial investment must be greater than 0.');
        if (rate < 0) throw new Error('Discount rate cannot be negative.');
        if (inflows.some((v) => isNaN(v))) throw new Error('Fill all annual cash inflow fields.');

        const res = CorpFinEngine.evaluateCapitalBudgeting({
          projectName: name,
          initialInvestment: init,
          cashInflows: inflows,
          discountRate: rate,
          salvageValue: scrap,
          targetPayback: maxPB,
          requiredARR: targetARR
        });

        const avgInv = (init + scrap) / 2;
        const arr = (avgProfit / avgInv) * 100;

        out.innerHTML = `
          <div class="corp-grid-3">
            <div class="corp-card"><div class="kpi-label">Payback Period</div><div class="kpi-value">${res.paybackPeriod !== null ? res.paybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</div></div>
            <div class="corp-card"><div class="kpi-label">Discounted Payback</div><div class="kpi-value">${res.discountedPaybackPeriod !== null ? res.discountedPaybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</div></div>
            <div class="corp-card"><div class="kpi-label">ARR</div><div class="kpi-value">${arr.toFixed(2)}%</div><div class="kpi-sub">Avg Inv: ${fmt(avgInv)}</div></div>
            <div class="corp-card"><div class="kpi-label">NPV</div><div class="kpi-value ${res.npv >= 0 ? 'positive' : 'negative'}">${fmt(res.npv)}</div></div>
            <div class="corp-card"><div class="kpi-label">IRR</div><div class="kpi-value">${res.irr !== null ? res.irr.toFixed(2) + '%' : 'N/A'}</div></div>
            <div class="corp-card"><div class="kpi-label">Profitability Index</div><div class="kpi-value ${res.pi > 1 ? 'positive' : 'negative'}">${res.pi.toFixed(2)}</div></div>
          </div>

          <div class="corp-card" style="margin-bottom:20px;">
            <h3 class="corp-card-title">Project Feasibility Summary</h3>
            <div class="corp-table-wrap">
              <table class="corp-table">
                <thead><tr><th>Technique</th><th class="num">Calculated Result</th><th>Decision</th></tr></thead>
                <tbody>
                  <tr><td>Payback Period</td><td class="num">${res.paybackPeriod !== null ? res.paybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</td><td>${res.paybackPeriod !== null && res.paybackPeriod <= maxPB ? 'Accept' : 'Reject'}</td></tr>
                  <tr><td>Discounted Payback</td><td class="num">${res.discountedPaybackPeriod !== null ? res.discountedPaybackPeriod.toFixed(2) + ' yrs' : 'Not Recovered'}</td><td>${res.discountedPaybackPeriod !== null && res.discountedPaybackPeriod <= maxPB ? 'Accept' : 'Reject'}</td></tr>
                  <tr><td>ARR</td><td class="num">${arr.toFixed(2)}%</td><td>${arr >= targetARR ? 'Accept' : 'Reject'}</td></tr>
                  <tr><td>NPV</td><td class="num">${fmt(res.npv)}</td><td>${res.npv > 0 ? 'Accept' : res.npv < 0 ? 'Reject' : 'Indifferent'}</td></tr>
                  <tr><td>IRR</td><td class="num">${res.irr !== null ? res.irr.toFixed(2) + '%' : 'N/A'}</td><td>${res.irr !== null && res.irr > rate ? 'Accept' : 'Reject'}</td></tr>
                  <tr><td>Profitability Index</td><td class="num">${res.pi.toFixed(2)}</td><td>${res.pi > 1 ? 'Accept' : 'Reject'}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        `;
      } catch (e) {
        out.innerHTML = `<div class="corp-alert corp-alert-danger">${esc(e.message)}</div>`;
      }
    });
    document.getElementById('cbResetBtn').addEventListener('click', () => { renderCFInputs(); document.getElementById('cbOut').innerHTML = ''; });
  }

  // =========================================================================
  // TAB 3: WORKING CAPITAL ESTIMATION
  // =========================================================================
  function renderWCTab() {
    const el = document.getElementById('mod-wc');
    el.innerHTML = `
      <div class="corp-page-header">
        <div>
          <div class="corp-kicker">Tab 03</div>
          <h1 class="corp-title">Working Capital Estimation</h1>
          <p class="corp-subtitle">Calculate Inventory Holding Period, Debtors Collection Period, Creditors Payment Period, and Net Working Capital.</p>
        </div>
      </div>

      <div class="corp-card" style="margin-bottom:20px;">
        <h3 class="corp-card-title">Business Operating Inputs (₹)</h3>
        <div class="corp-form-grid">
          <div class="corp-field"><label>Raw Material Inventory</label><input id="wcRM" type="number" min="0" value="400000"></div>
          <div class="corp-field"><label>Work-in-Progress Inventory</label><input id="wcWIP" type="number" min="0" value="150000"></div>
          <div class="corp-field"><label>Finished Goods Inventory</label><input id="wcFG" type="number" min="0" value="350000"></div>
          <div class="corp-field"><label>Cost of Goods Sold / Production Cost</label><input id="wcCOGS" type="number" min="1" value="4800000"></div>
          <div class="corp-field"><label>Credit Sales</label><input id="wcSales" type="number" min="1" value="7200000"></div>
          <div class="corp-field"><label>Average Trade Receivables</label><input id="wcRec" type="number" min="0" value="750000"></div>
          <div class="corp-field"><label>Credit Purchases</label><input id="wcPur" type="number" min="1" value="3200000"></div>
          <div class="corp-field"><label>Average Trade Payables</label><input id="wcPay" type="number" min="0" value="450000"></div>
          <div class="corp-field"><label>Current Assets</label><input id="wcCA" type="number" min="0" value="2000000"></div>
          <div class="corp-field"><label>Current Liabilities</label><input id="wcCL" type="number" min="0" value="900000"></div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="corp-btn corp-btn-primary" id="wcCalcBtn">Calculate Working Capital</button>
          <button class="corp-btn corp-btn-secondary" id="wcResetBtn">Reset</button>
        </div>
      </div>
      <div id="wcOut"></div>
    `;

    document.getElementById('wcCalcBtn').addEventListener('click', () => {
      const out = document.getElementById('wcOut');
      try {
        const rm = Number(document.getElementById('wcRM').value);
        const wip = Number(document.getElementById('wcWIP').value);
        const fg = Number(document.getElementById('wcFG').value);
        const cogs = Number(document.getElementById('wcCOGS').value);
        const sales = Number(document.getElementById('wcSales').value);
        const rec = Number(document.getElementById('wcRec').value);
        const pur = Number(document.getElementById('wcPur').value);
        const pay = Number(document.getElementById('wcPay').value);
        const ca = Number(document.getElementById('wcCA').value);
        const cl = Number(document.getElementById('wcCL').value);

        if (cogs <= 0 || sales <= 0 || pur <= 0) throw new Error('COGS, Credit Sales, and Credit Purchases must be greater than 0.');
        if ([rm, wip, fg, rec, pay, ca, cl].some((v) => v < 0 || isNaN(v))) throw new Error('All amounts must be non-negative numbers.');

        const avgInv = rm + wip + fg;
        const invDays = (avgInv / cogs) * 365;
        const debDays = (rec / sales) * 365;
        const credDays = (pay / pur) * 365;
        const nwc = ca - cl;

        const suggestions = [];
        if (invDays > 60) suggestions.push(`Inventory Holding Period is ${invDays.toFixed(1)} days — improve inventory management and avoid unnecessary stock accumulation.`);
        if (debDays > 45) suggestions.push(`Debtors Collection Period is ${debDays.toFixed(1)} days — follow up on overdue payments and tighten collection practices.`);
        if (credDays < 30) suggestions.push(`Creditors Payment Period is ${credDays.toFixed(1)} days — negotiate more favorable payment terms with suppliers.`);
        if (nwc < 0) suggestions.push(`Net Working Capital is negative (${fmt(nwc)}) — current liabilities exceed current assets.`);
        if (suggestions.length === 0) suggestions.push('Working capital cycle metrics are within healthy operating ranges.');

        out.innerHTML = `
          <div class="corp-grid-4">
            <div class="corp-card"><div class="kpi-label">Inventory Holding</div><div class="kpi-value">${invDays.toFixed(1)} days</div><div class="kpi-sub">(${fmt(avgInv)} / ${fmt(cogs)}) × 365</div></div>
            <div class="corp-card"><div class="kpi-label">Debtors Collection</div><div class="kpi-value">${debDays.toFixed(1)} days</div><div class="kpi-sub">(${fmt(rec)} / ${fmt(sales)}) × 365</div></div>
            <div class="corp-card"><div class="kpi-label">Creditors Payment</div><div class="kpi-value">${credDays.toFixed(1)} days</div><div class="kpi-sub">(${fmt(pay)} / ${fmt(pur)}) × 365</div></div>
            <div class="corp-card"><div class="kpi-label">Net Working Capital</div><div class="kpi-value ${nwc >= 0 ? 'positive' : 'negative'}">${fmt(nwc)}</div><div class="kpi-sub">${fmt(ca)} − ${fmt(cl)}</div></div>
          </div>
          <div class="corp-alert corp-alert-info">
            <strong>Working Capital Improvement Suggestions:</strong>
            <ul style="margin:8px 0 0 18px; padding:0;">${suggestions.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
          </div>
        `;
      } catch (e) {
        out.innerHTML = `<div class="corp-alert corp-alert-danger">${esc(e.message)}</div>`;
      }
    });
    document.getElementById('wcResetBtn').addEventListener('click', () => { document.getElementById('wcOut').innerHTML = ''; });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('finsight_theme') || 'light';
    if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    document.getElementById('themeToggle')?.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('finsight_theme', next);
    });

    document.querySelectorAll('.corp-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.module));
    });

    renderWaccTab();
    renderCapBudTab();
    renderWCTab();
  });
})();
