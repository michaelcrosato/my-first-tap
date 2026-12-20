import { readFileSync } from 'node:fs';
import { renderReport } from './render.js';

const style = readFileSync(new URL('./report.css', import.meta.url), 'utf8');
export const report = options => renderReport(style, options);
