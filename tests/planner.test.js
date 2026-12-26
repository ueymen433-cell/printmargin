const test=require('node:test'), assert=require('node:assert/strict');
const P=require('../engine.js');
const sample=require('node:fs').readFileSync(__dirname+'/../sample.csv','utf8');
const csv='name,currency,price,unitCost,supplierShipping\n';
test('sample, BOM, quotes, CRLF and round trip',()=>{
  const rows=P.importCSV('\ufeff'+sample.replaceAll('\n','\r\n'));
  assert.equal(rows.length,3);
  assert.equal(rows[0].name,'Sample tee, standard');
  rows[1].name='A "quote"';
  assert.deepEqual(P.importCSV(P.exportCSV(rows)),rows);
});
test('rejects whole malformed batches',()=>{
  for(const line of ['=cmd,USD,1,2,3','  @test,USD,1,2,3','a,EUR,1,2,3','a,USD,1,,3',
    'a,USD,1,-1,0','a,ZZZ,1,2,3','"broken,USD,1,2,3','a,USD,1,2,3,4','a,USD,Infinity,1,2'])
    assert.throws(()=>P.importCSV(csv+'ok,USD,1,2,3\n'+line));
});
test('bounds and header allowlist',()=>{
  for(const data of [csv+'a,USD,1,2,3\n'.repeat(201),'a'.repeat(524289),
    sample.replace('overhead','name'),sample.replace('overhead','__proto__')])
    assert.throws(()=>P.importCSV(data));
});
test('monthly profit separates reserves and overhead',()=>{
  const r=P.calculate({price:100,returnRate:5,regulatoryRate:1.67,adRate:12,sellerTax:2,monthlyOrders:10,overhead:40});
  assert.equal(r.profit,52.38);
  assert.equal(r.monthlyRevenue,1000);
  assert.equal(r.monthlyProfit,483.8);
  assert.equal(P.calculate({monthlyOrders:0,overhead:40}).monthlyProfit,-40);
});
test('guard volumes and percentages',()=>{
  for(const i of [{monthlyOrders:1.2},{returnRate:101},{regulatoryRate:120},{quantity:1e9,price:1e9}])
    assert.throws(()=>P.calculate(i));
});
test('shipping alone can cover costs',()=>assert.equal(P.minimumPrice({chargedShipping:100,discount:100}),0));
test('new costs affect price guidance',()=>{
  const i={returnRate:10,regulatoryRate:1,sellerTax:5};
  const price=P.minimumPrice(i,25),r=P.calculate({...i,price});
  assert.ok(price>P.minimumPrice({},25) && r.profit>=r.revenue*.25);
});
test('half cent rounding',()=>assert.equal(P.calculate({price:10.075}).items,10.08));
