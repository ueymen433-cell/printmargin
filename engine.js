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
    otherFixed: 0, fxRate: 1, targetMargin: 20, taxCollected: 0,
    regulatoryRate:0, returnRate:0, sellerTax:0, monthlyOrders:30, overhead:0
  };
  const round = x => Math.round(x * 100 + Math.abs(x * 100) * Number.EPSILON) / 100;
  function normalize(input = {}) {
    const o = {...fields, ...input};
    for (const name of Object.keys(fields)) {
      const value = Number(o[name]);
      if (!Number.isFinite(value) || value < 0 || value > 1e9) throw Error('Invalid value: ' + name);
      o[name] = value;
    }
    for (const name of ['transactionRate','paymentRate','adRate','otherRate','discount','targetMargin','regulatoryRate','returnRate']) {
      if (o[name] > 100) throw Error(name + ' must be 0–100%.');
    }
    if (!Number.isInteger(o.quantity) || o.quantity < 1) throw Error('Quantity must be a positive whole number.');
    if (!Number.isInteger(o.monthlyOrders)) throw Error('Use whole monthly orders.');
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
      regulatory: round(revenue*a.regulatoryRate/100),
      returns: round(revenue*a.returnRate/100),
      sellerTax: round(a.sellerTax),
      ads: round(revenue * a.adRate/100),
      other: round(revenue * a.otherRate/100 + a.otherFixed)
    };
    const cost = round(Object.values(parts).reduce((s,x)=>s+x,0));
    const profit = round(revenue - cost);
    const margin = revenue === 0 ? null : round(100 * profit / revenue);
    const monthlyRevenue=round(revenue*a.monthlyOrders);
    const monthlyProfit=round(profit*a.monthlyOrders-a.overhead);
    if ([cost,revenue,monthlyRevenue,monthlyProfit].some(x=>Math.abs(x)>1e12)) throw Error('Estimate exceeds supported range.');
    return { monthlyRevenue, monthlyProfit, revenue, items, parts, cost, profit, margin, taxCollected:a.taxCollected };
  }
  // Invert via monotonic bisection on integer cent prices, preserving the exact fee rounding.
  function minimumPrice(raw, marginPercent = 0) {
    const a = normalize({...raw,monthlyOrders:0,overhead:0});
    const target = Number(marginPercent)/100;
    if (!Number.isFinite(target) || target < 0 || target >= 1) return null;
    const rate = (a.transactionRate+a.paymentRate+a.adRate+a.otherRate+a.returnRate+a.regulatoryRate)/100;
    
    const meets = cents => {
      const v = calculate({...a,price:cents/100});
      return v.revenue > 0 && v.profit + 1e-9 >= target*v.revenue;
    };
    if (meets(0)) return 0;
    if (a.discount >= 100 || rate + target >= 1) return null;
    let lo=0, hi=100;
    const cap=Math.min(1e11,Math.floor(1e13/a.quantity));
    while(hi<cap && !meets(hi)) hi=Math.min(cap,hi*2);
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
    const keys=['name','currency',...Object.keys(fields),...reports];
    const lines=[keys.join(',')];
    for(const row of rows) {
      const input=normalize(row.input);
      const c=calculate(input);
      const values=[row.name,row.currency,...Object.keys(fields).map(k=>input[k]),c.revenue,c.cost,c.profit,c.margin,c.monthlyRevenue,c.monthlyProfit];
      lines.push(values.map(csvEscape).join(','));
    }
    return lines.join('\r\n')+'\r\n';
  }

  const currencies=['USD','GBP','EUR','TRY','CAD','AUD'];
  const reports=['revenue','estimatedCost','estimatedProfit','marginPercent','monthlyRevenue','monthlyProfit'];
  function importCSV(text) {
    if(text.length>524288) throw Error('CSV limit is 512 KiB.');
    const lines=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n+$/,'').split('\n');
    if(lines.length<2 || lines.length>201) throw Error('Provide 1–200 scenarios.');
    function split(line,n) {
      if(line.length>4096 || /[\x00-\x1f\x7f]/.test(line)) throw Error('Invalid line '+n);
      const cells=[];
      let i=0;
      while(i<=line.length){
        let value='';
        if(line[i]==='"'){
          i++;
          while(true){
            if(i>=line.length) throw Error('Unclosed quote on line '+n);
            const c=line[i++];
            if(c==='"'){
              if(line[i]!=='"') break;
              i++;
            }
            value+=c;
          }
          if(i<line.length && line[i]!==',') throw Error('Invalid quote on line '+n);
        } else {
          while(i<line.length && line[i]!==','){
            if(line[i]==='"') throw Error('Unexpected quote on line '+n);
            value+=line[i++];
          }
        }
        cells.push(value.trim());
        i++;
      }
      return cells;
    }
    const header=split(lines.shift(),1);
    const required=['name','currency','price','unitCost','supplierShipping'];
    const allowed=['name','currency',...Object.keys(fields),...reports];
    if(new Set(header).size!==header.length || header.some(k=>!allowed.includes(k)) || required.some(k=>!header.includes(k)))
      throw Error('Check headers against the sample CSV.');
    return lines.map((line,index)=>{
      try {
        const cells=split(line,index+2);
        if(cells.length!==header.length) throw Error('Wrong column count.');
        const row=Object.fromEntries(header.map((k,i)=>[k,cells[i]]));
        const {name,currency}=row;
        if(!name || name.length>91 || /^[=+@-]/.test(name)) throw Error('Use a short, plain product name.');
        if(!currencies.includes(currency)) throw Error('Unsupported currency.');
        if(currency!=='USD' && ['paymentRate','paymentFixed','listingFee','regulatoryRate'].some(k=>!(k in row)))
          throw Error('Include paymentRate, paymentFixed, listingFee and regulatoryRate outside USD.');
        const data={};
        for(const k of Object.keys(fields)) if(k in row){
          if(!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(row[k])) throw Error('Invalid '+k);
          data[k]=Number(row[k]);
        }
        const input=normalize(data);
        calculate(input);
        return {name,currency,input};
      }catch(e){throw Error('Row '+(index+2)+' · '+e.message)}
    });
  }
  return { importCSV,currencies,fields, normalize, calculate, minimumPrice, exportCSV };
});
