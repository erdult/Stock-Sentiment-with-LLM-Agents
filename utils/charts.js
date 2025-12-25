export function buildCharts(prices, sentiment) {
  return [{ type: "line", prices, sentiment }];
}