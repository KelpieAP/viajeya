import test from 'node:test';
import assert from 'node:assert/strict';

function computeRideTotal(baseFareMxn, tipMxn) {
  return Number((baseFareMxn + tipMxn).toFixed(2));
}

test('ViajeYa computes baseFare + tip accurately without NaN', () => {
  assert.equal(computeRideTotal(155, 0), 155);
  assert.equal(computeRideTotal(155, 20), 175);
});
