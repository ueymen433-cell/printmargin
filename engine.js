/* PrintMargin — dependency-free, configurable estimates, not marketplace fee advice. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrintMargin = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const fields = {
    price: 34.99, chargedShipping: 0, discount: 0, unitCost: 12, quantity: 1,
    supplierShipping: 5, packaging: 0, transactionRate: 6.5, paymentRate: 3,
    paymentFixed: 0.25, listingFee: 0.2, adRate: 0, otherRate: 0,
    otherFixed: 0, fxRate: 1, targetMargin: 20, taxCollected: 0
  };
  const round = x => Math.round((x + Number.EPSILON) * 100) / 100;
  function normalize(input = {}) {
    const o = {...fields, ...input};
    for (const name of Object.keys(fields)) {
      const value = Number(o[name]);
      if (!Number.isFinite(value) || value < 0 || value > 1e9) throw Error('Invalid value: ' + name);
      o[name] = value;
    }
    for (const name of ['transactionRate','paymentRate','adRate','otherRate','discount','targetMargin']) {
      if (o[name] > 100) throw Error(name + ' must be 0–100%.');
    }
    if (!Number.isInteger(o.quantity) || o.quantity < 1) throw Error('Quantity must be a positive whole number.');
    if (o.fxRate <= 0) throw Error('FX rate must be positive.');
    return o;
  }
  function calculate(raw) {
    const a = normalize(raw);
    // Each row models ONE order; quantity multiplies only the item price and unit cost.
    const items = round(a.price * a.quantity * (1 - a.discount/100));
    const revenue = round(items + a.chargedShipping);
    const parts = {
      production: round(a.unitCost * a.quantity * a.fxRate),
      fulfillment: round(a.supplierShipping * a.fxRate),
      packaging: round(a.packaging),
      transaction: round(revenue * a.transactionRate/100),
      payment: round((revenue + a.taxCollected) * a.paymentRate/100 + a.paymentFixed),
      listing: round(a.listingFee * a.quantity),
      ads: round(revenue * a.adRate/100),
      other: round(revenue * a.otherRate/100 + a.otherFixed)
    };
    const cost = round(Object.values(parts).reduce((s,x)=>s+x,0));
    const profit = round(revenue - cost);
    const margin = revenue === 0 ? null : round(100 * profit / revenue);
    return { revenue, items, parts, cost, profit, margin, taxCollected:a.taxCollected };
  }
  // Invert via monotonic bisection on integer cent prices, preserving the exact fee rounding.
  function minimumPrice(raw, marginPercent = 0) {
    const a = normalize(raw);
    const target = Number(marginPercent)/100;
    if (!Number.isFinite(target) || target < 0 || target >= 1) return null;
    const rate = (a.transactionRate+a.paymentRate+a.adRate+a.otherRate)/100;
    if (a.discount >= 100 || rate + target >= 1) return null;
    const meets = cents => {
      const v = calculate({...a,price:cents/100});
      return v.revenue > 0 && v.profit + 1e-9 >= target*v.revenue;
    };
    let lo=0, hi=100;
    while(!meets(hi) && hi<100000000) hi*=2;
    if(!meets(hi)) return null;
    while(lo<hi) {
      const mid=Math.floor((lo+hi)/2);
      if(meets(mid)) hi=mid; else lo=mid+1;
    }
    // Rounding of multiple fee buckets creates occasional cent-scale nonmonotonicity.
    // Search a bounded neighborhood; dashboard labels these as price estimates.
    for(let x=Math.max(0,lo-100);x<=lo;x++) if(meets(x)) return x/100;
    return lo/100;
  }
  function csvEscape(v) {
    let s=String(v??'');
    // Prevent formula execution for text values when loaded in common spreadsheets.
    if(typeof v==='string' && /^[\s]*[=+\-@\t\r]/.test(s)) s="'"+s;
    return '"' + s.replace(/"/g,'""') + '"';
  }
  function exportCSV(rows) {
    const keys=['name','currency',...Object.keys(fields),'revenue','estimatedCost','estimatedProfit','marginPercent'];
    const lines=[keys.join(',')];
    for(const row of rows) {
      const input=normalize(row.input);
      const c=calculate(input);
      const values=[row.name,row.currency,...Object.keys(fields).map(k=>input[k]),c.revenue,c.cost,c.profit,c.margin];
      lines.push(values.map(csvEscape).join(','));
    }
    return lines.join('\r\n')+'\r\n';
  }
  return { fields, normalize, calculate, minimumPrice, exportCSV };
});
