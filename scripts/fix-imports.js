const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, '..', 'apps', 'backend', 'src');

function walk(dir) {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const file of files) {
        const fullPath = path.join(dir, file.name);
        if (file.isDirectory()) {
            walk(fullPath);
        } else if (file.name.endsWith('.ts')) {
            fixFile(fullPath);
        }
    }
}

function fixFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;

    // افزودن .js به importهای نسبی بدون پسوند
    content = content.replace(
        /from\s+['"](\.[^'"]*?)['"]/g,
        (match, p1) => {
            // اگر از قبل پسوند دارد، دست نزن
            if (p1.endsWith('.js') || p1.endsWith('.json') || p1.endsWith('.d')) {
                return match;
            }
            // اگر به فایل یا پوشه اشاره می‌کند، .js اضافه کن
            return `from '${p1}.js'`;
        }
    );

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Fixed: ${filePath}`);
    }
}

walk(SRC_DIR);
console.log('Done.');