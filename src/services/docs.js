import fs from 'fs/promises';
import path from 'path';

const CANDIDATES = ['README.md', 'readme.md', 'index.md', 'INDEX.md'];

export async function getDocsInfo(dirPath) {
  const docsDir = path.join(dirPath, '.docs');

  try {
    await fs.access(docsDir);
  } catch {
    return { hasDocs: false, summary: '' };
  }

  for (const filename of CANDIDATES) {
    try {
      const content = await fs.readFile(path.join(docsDir, filename), 'utf8');
      return { hasDocs: true, summary: extractSummary(content) };
    } catch {
      // próximo candidato
    }
  }

  return { hasDocs: true, summary: '' };
}

function extractSummary(markdown) {
  const text = markdown.replace(/^---[\s\S]*?---\n/, '');

  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#') || t.startsWith('-') ||
        t.startsWith('*') || t.startsWith('```') || t.startsWith('>')) continue;
    if (t.length > 20) return t.slice(0, 300);
  }

  return '';
}
