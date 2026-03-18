import { cpSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const srcTemplates = join(__dirname, '..', 'src', 'workflows', 'templates');
const distTemplates = join(__dirname, '..', 'dist', 'workflows', 'templates');

console.log('Copying templates...');
console.log(`From: ${srcTemplates}`);
console.log(`To: ${distTemplates}`);

cpSync(srcTemplates, distTemplates, { recursive: true });

console.log('Templates copied successfully!');

