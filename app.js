(function () {
  'use strict';
  const P=window.PrintMargin, $=id=>document.getElementById(id);
  const groups={
    revenueFields:[['price','Item price'],['quantity','Quantity',1],['chargedShipping','Shipping charged'],['discount','Discount (%)'],['taxCollected','Buyer tax collected']],
    costFields:[['unitCost','Supplier unit cost'],['supplierShipping','Supplier postage (order)'],['fxRate','Supplier → sales FX',0.0001],['packaging','Packaging / extras']],
    feeFields:[['transactionRate','Transaction (%)'],['paymentRate','Payment (%)'],['paymentFixed','Payment flat fee'],['listingFee','Listing fee per item'],['adRate','Offsite/ad (%)'],['regulatoryRate','Regulatory (%)'],['returnRate','Return reserve (%)'],['sellerTax','Seller tax / order'],['otherRate','Other fees (%)'],['otherFixed','Other fixed fee']],
    targetFields:[['monthlyOrders','Orders / month',1],['overhead','Monthly overhead'],['targetMargin','Desired margin (%)']]
  };
  for(const [group,fields] of Object.entries(groups)) for(const [key,label,step=0.01] of fields){
    const el=document.createElement('label');el.textContent=label;
    const input=document.createElement('input');input.type='number';input.min=key==='quantity'?1:key==='fxRate'?0.0001:0;
    input.step=step;input.id=key;input.value=P.fields[key];input.required=true;
    if(/Rate$/.test(key)&&key!=='fxRate'||['discount','targetMargin'].includes(key))input.max=100;
    el.append(input);$(group).append(el);
  }
  function valid(i){try{return i && P.calculate(i)}catch{return false}}
  let rows=[];
  try {let v=JSON.parse(localStorage.getItem('printmargin-scenarios-v1')||'[]');if(Array.isArray(v))rows=v.filter(x=>x&&typeof x.name==='string'&&P.currencies.includes(x.currency)&&valid(x.input)).slice(0,200)}catch(_){}
  const input=()=>Object.fromEntries(Object.keys(P.fields).map(k=>[k,$(k).valueAsNumber]));
  const money=(n,c=$('currency').value)=>n==null?'N/A':new Intl.NumberFormat('en-US',{style:'currency',currency:c,maximumFractionDigits:2}).format(n);
  const persist=()=>{try{localStorage.setItem('printmargin-scenarios-v1',JSON.stringify(rows))}catch(_){$('error').textContent='Browser storage unavailable; export CSV to keep scenarios.'}};
  const labels={returns:'Return reserve',sellerTax:'Seller tax',regulatory:'Regulatory fee',production:'Product production',fulfillment:'Supplier shipping',packaging:'Packaging / extras',transaction:'Marketplace transaction',payment:'Payment processing',listing:'Listing fees',ads:'Advertising fees',other:'Other fees'};
  function update(){
    try{
      const i=input(), r=P.calculate(i);
      $('volume').textContent=i.monthlyOrders+' orders / month';
      $('sales').textContent=money(r.monthlyRevenue);
      $('net').textContent=money(r.monthlyProfit);$('error').textContent='';$('save').disabled=false;
      $('profit').textContent=money(r.profit);$('margin').textContent=r.margin===null?'Margin undefined':r.margin.toFixed(1)+'% margin';
      $('revenue').textContent=money(r.revenue);$('cost').textContent=money(r.cost);$('costTotal').textContent=money(r.cost);
      $('breakEven').textContent=money(P.minimumPrice(i));$('targetPrice').textContent=money(P.minimumPrice(i,i.targetMargin));
      $('status').textContent=r.profit<0?'This scenario is estimated to lose money.':r.profit===0?'This order is estimated to break even.':'Excludes expenses and taxes you have not entered.';
      $('profit').parentElement.classList.toggle('loss',r.profit<0);
      $('bars').replaceChildren();for(const value of [r.cost,Math.max(0,r.profit)]){const s=document.createElement('span');s.style.width=(100*value/(Math.max(r.revenue,r.cost)||1))+'%';$('bars').append(s)}
      $('breakdown').replaceChildren();for(const [k,v] of Object.entries(r.parts)){
        const d=document.createElement('div');d.className='breakrow';const s=document.createElement('span'),b=document.createElement('b');s.textContent=labels[k];b.textContent=money(v);d.append(s,b);$('breakdown').append(d)
      }
      return r;
    }catch(e){$('error').textContent='Enter valid non-negative numbers. '+e.message;$('save').disabled=true;for(const id of ['sales','net','volume','profit','margin','revenue','cost','costTotal','breakEven','targetPrice'])$(id).textContent='—';$('breakdown').replaceChildren();$('bars').replaceChildren();$('status').textContent='';return null}
  }
  function renderRows(){
    $('table').replaceChildren();$('export').disabled=rows.length===0;$('clear').hidden=rows.length===0;
    if(!rows.length){const d=document.createElement('div');d.className='empty';d.textContent='No saved scenarios yet. Plan an order and save it to compare.';$('table').append(d);return}
    const t=document.createElement('table'), h=t.createTHead().insertRow();
    for(const label of ['Scenario','Revenue','Profit','Margin','Monthly profit','Actions']){const th=document.createElement('th');th.scope='col';th.textContent=label;h.append(th)}const b=t.createTBody();
    rows.forEach((x,idx)=>{let r;try{r=P.calculate(x.input)}catch(_){return}const row=b.insertRow();for(const v of [x.name,money(r.revenue,x.currency),money(r.profit,x.currency),r.margin===null?'N/A':r.margin+'%',money(r.monthlyProfit,x.currency)]){const td=row.insertCell();td.textContent=v}
      const td=row.insertCell(), load=document.createElement('button'),remove=document.createElement('button');load.textContent='Load';remove.textContent='Remove';for(const bt of [load,remove])bt.className='rowbutton';load.onclick=()=>{const i=P.normalize(x.input);for(const [k,v]of Object.entries(i))if(Object.hasOwn(P.fields,k))$(k).value=v;$('name').value=x.name;$('currency').value=x.currency;custom('Loaded saved rates.');update();$('form').scrollIntoView({behavior:'smooth',block:'start'})};remove.onclick=()=>{rows.splice(idx,1);persist();renderRows()};td.append(load,' ',remove)
    });$('table').append(t);
  }
  $('form').addEventListener('input',update);$('form').addEventListener('submit',e=>e.preventDefault());
  $('save').onclick=()=>{if(!update())return;if(rows.length>=200){$('error').textContent='Export or remove older scenarios first (maximum 200).';return}rows.push({name:$('name').value.trim()||'Untitled',currency:$('currency').value,input:input()});persist();renderRows();$('save').textContent='✓ Saved';setTimeout(()=>$('save').textContent='+ Save scenario',1000)};
  $('reset').onclick=()=>{for(const [k,v] of Object.entries(P.fields))$(k).value=v;$('name').value='My first tee';$('currency').value='USD';custom('US example.');update()};
  $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([P.exportCSV(rows)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='printmargin-scenarios.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  $('clear').onclick=()=>{if(confirm('Remove all saved scenarios from this browser?')){rows=[];persist();renderRows()}};
  // Location, settlement currency, processing %, flat fee, regulatory %.
  const presets=[
    ['United States','USD',3,.25,0],['United Kingdom','GBP',4,.20,.48],
    ['Germany','EUR',4,.30,0],['Türkiye','TRY',6.5,14,1.67],
    ['Canada · domestic / US','CAD',3,.25,.50],['Canada · other','CAD',4,.25,.50],
    ['Australia · domestic','AUD',3,.25,0],['Australia · international','AUD',4,.25,0]
  ];
  presets.forEach(([place,code],i)=>$('preset').add(new Option(place+' · '+code,i)));
  function custom(message){
    $('preset').value='';
    $('notice').textContent=message;
  }
  $('preset').onchange=()=>{
    const preset=presets[$('preset').value];
    if(!preset) return custom('Current rates retained.');
    const [,currency,paymentRate,paymentFixed,regulatoryRate]=preset;
    const listingFee=currency==='USD'?0.2:'';
    for(const [k,v] of Object.entries({currency,paymentRate,paymentFixed,regulatoryRate,transactionRate:6.5,listingFee})) $(k).value=v;
    $('notice').textContent='Review all amounts and FX. Other inputs retained without conversion.';
    update();
  };
  $('currency').onchange=()=>{
    $('listingFee').value=$('paymentFixed').value='';
    custom('Enter both flat fees and review all rates. No amounts converted.');
    update();
  };
  $('feeFields').oninput=()=>custom('Custom inputs. Check your rates before saving.');
  $('file').onchange=async()=>{
    const file=$('file').files[0];
    if(!file) return;
    $('file').disabled=true;
    try{
      if(file.size>524288) throw Error('CSV limit is 512 KiB.');
      const batch=P.importCSV(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
      if(rows.length+batch.length>200) throw Error('Maximum 200 saved scenarios.');
      rows.push(...batch);
      renderRows();
      persist();
      $('feedback').textContent='Added '+batch.length+' scenarios. Choose Load to inspect one.';
    }catch(e){$('feedback').textContent='Import failed. '+e.message}
    finally{$('file').value='';$('file').disabled=false}
  };
  update();renderRows();
})();
