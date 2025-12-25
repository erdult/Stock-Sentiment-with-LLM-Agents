import { pearsonCorrelation, computePostReturns } from "../utils/stats.js";

function almostEqual(a, b, eps = 1e-6) {
  if (a === null && b === null) return true;
  return Math.abs(a - b) < eps;
}

// simple synthetic data
const priceHistory = [
  { date: '2025-01-01', close: 100 }, // idx 0
  { date: '2025-01-02', close: 105 }, // idx 1
  { date: '2025-01-03', close: 110 }, // idx 2
  { date: '2025-01-04', close: 100 }, // idx 3
  { date: '2025-01-05', close: 90  }, // idx 4
  { date: '2025-01-06', close: 95  }  // idx 5
];

const dailySentiment = [
  { date: '2025-01-01', score: 1 },
  { date: '2025-01-02', score: 0 },
  { date: '2025-01-03', score: -1 }
];

const returns = computePostReturns(priceHistory, dailySentiment.map(d => d.date), 3);
console.log('computed returns:', returns);

// aligned pairs should be: (1, (100->100)=0), (0, (105->90)=-0.142857...), (-1, (110->95)=-0.13636...)
if (returns.length !== 3) throw new Error('expected 3 returns for provided data');

const xs = dailySentiment.map(d => d.score);
const ys = returns.map(r => r.ret);

const corr = pearsonCorrelation(xs, ys);
console.log('pearson correlation:', corr);
if (!Number.isFinite(corr)) throw new Error('expected finite correlation');

// edge case: insufficient data
if (pearsonCorrelation([1], [2]) !== null) throw new Error('expected null for insufficient length');

console.log('TESTS PASSED');
