/** The separator that follows item `index` of `count` when names are read out as a sentence: "A, B and C". */
export function labelSeparator(index: number, count: number): string {
  if (index >= count - 1) return '';
  return index === count - 2 ? ' and ' : ', ';
}

/**
 * A control's name as it reads inside a sentence: the first name keeps its capital, a later one drops it ("Visual effect and animate
 * page entrance"). A name with another capital in it ("Show Flought badge") is left alone, so proper names survive.
 */
export function labelInSentence(label: string, index: number): string {
  if (index === 0 || !label || /[A-Z]/.test(label.slice(1))) return label;
  return label[0].toLowerCase() + label.slice(1);
}

export function joinLabels(labels: readonly string[]): string {
  return labels.map((label, index) => `${label}${labelSeparator(index, labels.length)}`).join('');
}
