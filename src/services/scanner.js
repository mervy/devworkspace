import fs from 'fs/promises';
import path from 'path';
import config from '../config/index.js';
import Category from '../models/Category.js';
import Project from '../models/Project.js';
import { getGitInfo } from './git.js';
import { getDocsInfo } from './docs.js';

function toSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Mapeamento de slug da categoria → arquivo local em /assets/logos/
const ICON_MAP = {
  php:        '/assets/logos/php.png',
  javascript:        '/assets/logos/javascript.png',
  python:     '/assets/logos/python.png',
  rust:       '/assets/logos/rust.png',
  go:         '/assets/logos/golang.png',
  node:       '/assets/logos/node.png',
  react:      '/assets/logos/react.png',
  static:       '/assets/logos/html.png',
  api:       '/assets/logos/api.png',
  games:       '/assets/logos/games.png',
  mobile:       '/assets/logos/mobile.png',
};

// Retorna true se a pasta é um agrupador (sem .git, mas tem subpastas)
async function isGroupFolder(dirPath) {
  try {
    await fs.access(path.join(dirPath, '.git'));
    return false; // tem .git → é projeto
  } catch { /* sem .git, continua */ }

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    return entries.some(e => e.isDirectory() && !e.name.startsWith('.'));
  } catch {
    return false;
  }
}

async function getSubdirs(dirPath) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  return entries
    .filter(e => e.isDirectory() && !e.name.startsWith('.'))
    .map(e => ({ name: e.name, fullPath: path.join(dirPath, e.name) }));
}

async function upsertProject(subDir, category, group, foundSlugs) {
  const projectSlug = `${category.slug}-${toSlug(subDir.name)}`;
  foundSlugs.push(projectSlug);

  let folderCreatedAt = null;
  try {
    const stat = await fs.stat(subDir.fullPath);
    folderCreatedAt = stat.birthtime;
  } catch { /* ignora */ }

  const [gitInfo, docsInfo] = await Promise.all([
    getGitInfo(subDir.fullPath),
    getDocsInfo(subDir.fullPath),
  ]);

  await Project.findOneAndUpdate(
    { slug: projectSlug },
    {
      $set: {
        name: subDir.name,
        category: category._id,
        fullPath: subDir.fullPath,
        group: group || '',
        isActive: true,
        lastScannedAt: new Date(),
        folderCreatedAt,
        hasDocs: docsInfo.hasDocs,
        summary: docsInfo.summary,
        ...gitInfo,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function scan() {
  const panelName = path.basename(config.rootDir);
  console.log(`[scanner] Varrendo ${config.siblingsDir} (excluindo "${panelName}")`);

  let topDirs;
  try {
    const entries = await fs.readdir(config.siblingsDir, { withFileTypes: true });
    topDirs = entries
      .filter(e => e.isDirectory() && e.name !== panelName && !e.name.startsWith('.'))
      .map(e => ({ name: e.name, fullPath: path.join(config.siblingsDir, e.name) }));
  } catch (err) {
    console.error('[scanner] Erro ao ler diretório raiz:', err.message);
    return;
  }

  for (const topDir of topDirs) {
    const categorySlug = toSlug(topDir.name);
    const icon = ICON_MAP[categorySlug] || '';

    // icon: atualiza sempre se existe no mapa; não sobrescreve ícones customizados (fora do mapa)
    const iconUpdate = icon ? { icon } : {};
    const category = await Category.findOneAndUpdate(
      { slug: categorySlug },
      { $set: { name: topDir.name, ...iconUpdate } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    let subDirs;
    try {
      subDirs = await getSubdirs(topDir.fullPath);
    } catch {
      continue;
    }

    const foundSlugs = [];

    for (const subDir of subDirs) {
      if (await isGroupFolder(subDir.fullPath)) {
        // Pasta de agrupamento (ex: games/phaser/) — escaneia os filhos como projetos
        let children;
        try {
          children = await getSubdirs(subDir.fullPath);
        } catch {
          continue;
        }
        for (const child of children) {
          await upsertProject(child, category, subDir.name, foundSlugs);
        }
      } else {
        // Projeto direto
        await upsertProject(subDir, category, null, foundSlugs);
      }
    }

    // Projetos cujas pastas foram removidas → soft delete
    await Project.updateMany(
      { category: category._id, slug: { $nin: foundSlugs } },
      { $set: { isActive: false } }
    );
  }

  console.log('[scanner] Varredura concluída.');
}
