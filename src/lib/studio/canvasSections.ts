import type { CanvasElement, CreatorCanvas } from '../creatorCanvasTypes';

function appendElements(canvas: CreatorCanvas, target: string, elements: CanvasElement[]): CreatorCanvas {
  const sections = canvas.sections.map(section => ({ ...section, elements: [...section.elements] }));
  let destination = sections.find(section => section.sectionId === target);
  if (!destination) { destination = { sectionId: target, elements: [] }; sections.push(destination); }
  destination.elements.push(...elements);
  return { ...canvas, sections };
}

export function moveCanvasBlock(canvas: CreatorCanvas, blockId: string, target: string): CreatorCanvas {
  const origin = canvas.sections.find(section => section.elements.some(element => element.blockId === blockId));
  if (!origin || origin.sectionId === target) return canvas;
  const element = origin.elements.find(item => item.blockId === blockId);
  if (!element) return canvas;
  const without = { ...canvas, sections: canvas.sections.map(section => section.sectionId === origin.sectionId
    ? { ...section, elements: section.elements.filter(item => item.blockId !== blockId) } : section) };
  return appendElements(without, target, [element]);
}

export function deleteCanvasSection(canvas: CreatorCanvas, sectionId: string, target: string): CreatorCanvas {
  const removed = canvas.sections.find(section => section.sectionId === sectionId);
  if (!removed) return canvas;
  const without = { ...canvas, sections: canvas.sections.filter(section => section.sectionId !== sectionId) };
  return removed.elements.length ? appendElements(without, target, removed.elements) : without;
}

export function duplicateCanvasSection(canvas: CreatorCanvas, sectionId: string, target: string, blockIds: ReadonlyMap<string, string>): CreatorCanvas {
  const source = canvas.sections.find(section => section.sectionId === sectionId);
  if (!source) return canvas;
  const elements = source.elements.flatMap(element => {
    const id = blockIds.get(element.blockId);
    return id ? [{ ...structuredClone(element), blockId: id }] : [];
  });
  return appendElements(canvas, target, elements);
}
