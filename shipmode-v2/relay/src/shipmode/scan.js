const fs = require('fs');
const path = require('path');

function scanProject(rootPath) {
  const issues = [];
  function walk(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (file.endsWith('.js')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split('\n').length;
        if (lines > 600) {
          issues.push(`${fullPath}: ${lines} lines (exceeds 600)`);
        }
      }
    }
  }
  walk(rootPath);
  return issues;
}

if (require.main === module) {
  const root = process.argv[2] || '.';
  const problems = scanProject(root);
  if (problems.length) {
    console.error('❌ Structure violations:');
    problems.forEach(p => console.error(p));
    process.exit(1);
  } else {
    console.log('✅ All files within limits.');
  }
}
