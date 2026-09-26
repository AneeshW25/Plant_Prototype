import fs from 'node:fs';
import path from 'node:path';

const projectRoot = 'c:/Users/ADMIN/Documents/Taxonomy/botany-website';
const publicDir = path.join(projectRoot, 'public/plant_images');

const speciesDirs = fs.readdirSync(publicDir);
const tree = {};

for (const sp of speciesDirs) {
  const spPath = path.join(publicDir, sp);
  if (fs.statSync(spPath).isDirectory()) {
    tree[sp] = {};
    const organs = fs.readdirSync(spPath);
    for (const org of organs) {
      const orgPath = path.join(spPath, org);
      if (fs.statSync(orgPath).isDirectory()) {
        const files = fs.readdirSync(orgPath).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
        tree[sp][org] = files.map(f => `/plant_images/${encodeURIComponent(sp)}/${org}/${encodeURIComponent(f)}`);
      }
    }
  }
}

console.log(JSON.stringify(tree, null, 2));
