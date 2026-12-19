export const referenceIds = text => [...String(text ?? '').matchAll(/\[\[(\d+)\|[^\]]+\]\]/g)].map(match => Number(match[1]));

export function normalizeRelated(document) {
  const relatedIds = new Set(document.relatedIds ?? []);
  const notes = [document.relatedNotes ?? ''];
  const blocks = document.blocks.filter(block => {
    if (block.type !== 'related') return true;
    for (const id of referenceIds(block.text)) relatedIds.add(id);
    notes.push(...block.text.split('\n').filter(line => line.trim() && !referenceIds(line).length));
    return false;
  });
  return { ...document, blocks, relatedIds: [...relatedIds].map(Number).filter(Number.isSafeInteger), relatedNotes: notes.filter(Boolean).join('\n') };
}

export function inlineReferenceIds(doc) {
  return [...new Set([...doc.blocks.filter(block => block.type !== 'related').map(block => block.text), doc.conclusion ?? ''].flatMap(referenceIds))];
}

export function articleReferenceIds(document) {
  const doc = normalizeRelated(document);
  return [...new Set([...inlineReferenceIds(doc), ...doc.relatedIds])];
}

// Remove empty draft placeholders and keep citation numbers aligned with visible sources.
export function readingDocument(document) {
  const doc = normalizeRelated(document);
  const indexes = new Map(), sources = [];
  doc.sources.forEach((source, index) => {
    if (!source.label.trim() && !source.url.trim()) return;
    sources.push({ label: source.label.trim(), url: source.url.trim() });
    indexes.set(index + 1, sources.length);
  });
  return { ...doc, title: doc.title.trim(), headline: doc.headline.trim(), summary: doc.summary.trim(), meta: (doc.meta ?? '').trim(), sources, blocks: doc.blocks.filter(block => block.text.trim()).map(block => ({ ...block, text: block.text.trim(), citations: (block.citations ?? []).map(number => indexes.get(number)).filter(Boolean) })), conclusion: (doc.conclusion ?? '').trim(), relatedNotes: doc.relatedNotes.trim() };
}
