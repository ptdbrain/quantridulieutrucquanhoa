/* Copy edited site files into the local build (dist) and the delivered dashboard without Python.
 * data.js is reused from the existing delivery; regenerate it with `python -m src.build_hust_delivery` when source tables change.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const site = path.join(root, 'hust-dashboard/site');
const targets = [path.join(root, 'hust-dashboard/dist'), path.join(root, 'outputs/hust_delivery/dashboard')];
const delivered = path.join(targets[1], 'data.js');
for (const target of targets) {
    fs.mkdirSync(target, {recursive: true});
    for (const name of fs.readdirSync(site)) fs.copyFileSync(path.join(site, name), path.join(target, name));
    const data = path.join(target, 'data.js');
    if (!fs.existsSync(data)) fs.copyFileSync(delivered, data);
}
console.log('Synced', fs.readdirSync(site).length, 'site files to', targets.map(t => path.relative(root, t)).join(' and '));
