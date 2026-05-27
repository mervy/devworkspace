import fs from 'fs/promises';
import path from 'path';

const README_CANDIDATES = ['README.md', 'readme.md', 'Readme.md'];
const DOCS_CANDIDATES   = ['README.md', 'readme.md', 'index.md', 'INDEX.md'];

export async function getDocsInfo(dirPath) {
  // 1. Tenta .docs/README.md primeiro
  const docsDir = path.join(dirPath, '.docs');
  try {
    await fs.access(docsDir);
    for (const filename of DOCS_CANDIDATES) {
      try {
        const content = await fs.readFile(path.join(docsDir, filename), 'utf8');
        return { hasDocs: true, summary: extractSummary(content) };
      } catch { /* próximo */ }
    }
    return { hasDocs: true, summary: '' };
  } catch { /* sem .docs/ */ }

  // 2. Fallback: README.md na raiz do projeto
  for (const filename of README_CANDIDATES) {
    try {
      const content = await fs.readFile(path.join(dirPath, filename), 'utf8');
      return { hasDocs: false, summary: extractSummary(content) };
    } catch { /* próximo */ }
  }

  return { hasDocs: false, summary: '' };
}

function extractSummary(markdown) {
  // Remove frontmatter YAML
  const text = markdown.replace(/^---[\s\S]*?---\n/, '');

  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#') || t.startsWith('-') ||
        t.startsWith('*') || t.startsWith('```') || t.startsWith('>') ||
        t.startsWith('!') || t.startsWith('[')) continue;
    if (t.length > 20) return t.slice(0, 300);
  }

  return '';
}
