export type TemplateId = 'canvas' | 'persona' | 'journal' | 'frame' | 'sound' | 'motion' | 'corner' | 'practice'
  | 'market' | 'shelf' | 'ledger' | 'relay' | 'gather' | 'learn' | 'index' | 'press' | 'table' | 'club' | 'resume' | 'launch';

export const TEMPLATE_IDS: readonly TemplateId[] = [
  'canvas', 'persona', 'journal', 'frame', 'sound', 'motion', 'corner', 'practice',
  'market', 'shelf', 'ledger', 'relay', 'gather', 'learn', 'index', 'press', 'table', 'club', 'resume', 'launch',
];

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && TEMPLATE_IDS.some(id => id === value);
}
