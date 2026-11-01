/** The separator that follows item `index` of `count` when names are read out as a sentence: "A, B and C". */
export function labelSeparator(index: number, count: number): string {
  if (index >= count - 1) return '';
  return index === count - 2 ? ' and ' : ', ';
}

export function joinLabels(labels: readonly string[]): string {
  return labels.map((label, index) => `${label}${labelSeparator(index, labels.length)}`).join('');
}
