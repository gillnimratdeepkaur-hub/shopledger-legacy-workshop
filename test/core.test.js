var test = require('node:test');
var assert = require('node:assert/strict');

var dates = require('../lib/dates');
var inventory = require('../lib/inventory');
var ledger = require('../lib/ledger');
var orders = require('../lib/orders');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var coupons = require('../lib/coupons');

test('date keys sort chronologically and fiscal years use the normalized date', function () {
  assert.equal(dates.normalizeDateKey('09/12/2026'), '2026-12-09');
  assert.equal(dates.normalizeDateKey('2026-12-09'), '2026-12-09');
  assert.ok(dates.normalizeDateKey('2026-02-01') < dates.normalizeDateKey('2026-11-30'));
  assert.equal(dates.getFiscalYear('2026-03-31'), 'FY25-26');
  assert.equal(dates.getFiscalYear('2026-04-01'), 'FY26-27');
  assert.equal(dates.getFiscalYear('bad-date'), '');
});

test('inventory permits exact available stock but aggregates duplicate product lines', function () {
  var products = [{ id: 1, name: 'Rice', stock: 5, reserved: 1 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 4 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 3 }, { id: 1, qty: 2 }]).ok, false);
});

test('cancelling an order restores stock and reverses a Khata debit', function () {
  var db = {
    products: [{ id: 1, stock: 8, reserved: 0 }],
    orders: [{ id: 1, status: 'completed', paymentMode: 'khata', customerId: 7, total: 20,
      items: [{ id: 1, qty: 2 }] }],
    customers: [{ id: 7, openingBalance: 0, totalBilled: 20, totalSettled: 0 }]
  };
  var result = orders.cancel(db, 1, 'QA');
  assert.equal(result.ok, true);
  assert.equal(db.products[0].stock, 10);
  assert.equal(db.customers[0].totalBilled, 0);
});

test('settlement converts request strings to validated numbers', function () {
  var db = { customers: [{ id: 2, openingBalance: 0, totalBilled: 100, totalSettled: 0 }],
    nextSettlementId: 1, settlements: [] };
  var result = ledger.recordSettlement(db, 2, '25.50', 'cash', 'QA');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 25.5);
  assert.equal(db.customers[0].balance, 74.5);
  assert.equal(typeof result.settlement.amount, 'number');
  assert.equal(ledger.recordSettlement(db, 2, 'nope', 'cash', '').ok, false);
});

test('invoice and checkout calculations agree for HSN tax and stored coupon discount', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', gstRate: 0.05, price: 100, qty: 2 }];
  var totals = pricing.computeTotals(items, 'WELCOME');
  var order = Object.assign({ items: items, coupon: 'WELCOME' }, totals);
  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.tax, totals.tax);
  assert.equal(figures.discount, totals.discount);
  assert.equal(figures.total, totals.total);
});

test('coupon lookup rejects inherited object property names', function () {
  assert.equal(coupons.validate('constructor', 1000).valid, false);
  assert.equal(coupons.validate('__proto__', 1000).valid, false);
});
