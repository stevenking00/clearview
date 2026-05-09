const fs = require("fs");
const path = require("path");
const acorn = require("acorn");
const walk = require("acorn-walk");

const MAX_LINES = 600;

// Simple heuristic: split if lines > MAX_LINES * 1.2 (to avoid unnecessary splits)
function needsSplit(content) {
  return content.split("\n").length > MAX_LINES * 1.2;
}

// Extract top-level nodes (functions, classes, exports, etc.)
function getTopLevelNodes(content) {
  let ast;
  try {
    ast = acorn.parse(content, { ecmaVersion: 2022, sourceType: "module" });
  } catch (e) {
    console.warn("⚠️ AST parse error, falling back to line split:", e.message);
    return null;
  }

  const nodes = [];
  walk.simple(ast, {
    FunctionDeclaration(node) {
      if (node.type === "FunctionDeclaration") nodes.push(node);
    },
    ClassDeclaration(node) {
      nodes.push(node);
    },
    ExportNamedDeclaration(node) {
      if (node.declaration) nodes.push(node.declaration);
    },
    ExportDefaultDeclaration(node) {
      nodes.push({ type: "ExportDefault", declaration: node.declaration });
    },
    VariableDeclaration(node) {
      // Only top-level const/let/var that export something
      if (node.declarations.some(d => d.id && d.id.name)) nodes.push(node);
    }
  });
  return nodes;
}

// Find good split points: after a top-level node that ends before mid-point
function findSplitPoints(lines, nodes, totalLines) {
  const mid = totalLines / 2;
  let bestSplit = Math.floor(totalLines / 2);
  let minDist = Infinity;

  for (const node of nodes) {
    if (!node.loc) continue;
    const endLine = node.loc.end.line - 1; // zero-index
    if (endLine >= totalLines) continue;
    const dist = Math.abs(endLine - mid);
    if (dist < minDist && endLine > 10 && endLine < totalLines - 10) {
      minDist = dist;
      bestSplit = endLine + 1; // split after this node
    }
  }
  return bestSplit;
}

function splitFileIntelligently(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split("\n");
  if (!needsSplit(content)) return false;

  console.log(`\n🧠 INTELLIGENT SPLIT: ${filePath} (${lines.length} lines)`);

  const topNodes = getTopLevelNodes(content);
  let splitLine = Math.floor(lines.length / 2);
  if (topNodes) {
    splitLine = findSplitPoints(lines, topNodes, lines.length);
  } else {
    // fallback to naive split near a blank line
    for (let i = splitLine; i < splitLine + 50 && i < lines.length; i++) {
      if (lines[i].trim() === "") {
        splitLine = i + 1;
        break;
      }
    }
  }

  const part1 = lines.slice(0, splitLine);
  const part2 = lines.slice(splitLine);

  const dir = path.dirname(filePath);
  const base = path.basename(filePath, ".js");

  const file1 = path.join(dir, `${base}_core.js`);
  const file2 = path.join(dir, `${base}_extras.js`);

  // Write parts
  fs.writeFileSync(file1, part1.join("\n"));
  fs.writeFileSync(file2, part2.join("\n"));

  // Remove original
  fs.unlinkSync(filePath);

  // Create index that re-exports both
  const indexContent = `// Intelligent split by ShipMode v2
export * from './${base}_core.js';
export * from './${base}_extras.js';
`;
  const indexPath = path.join(dir, `${base}.js`);
  fs.writeFileSync(indexPath, indexContent);

  console.log(`✅ Split complete (intelligent):\n   ${file1} (${part1.length} lines)\n   ${file2} (${part2.length} lines)\n   Index: ${indexPath}`);
  return true;
}

function walkAndSplit(dir) {
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (item !== "node_modules") walkAndSplit(full);
    } else if (full.endsWith(".js") && !full.includes("_core") && !full.includes("_extras") && !full.includes("autosplit")) {
      splitFileIntelligently(full);
    }
  }
}

if (require.main === module) {
  const target = process.argv[2] || "./src";
  console.log(`🧠 Scanning ${target} for files > ${MAX_LINES} lines (intelligent split)...`);
  walkAndSplit(target);
  console.log("🏁 Intelligent split complete.");
}
