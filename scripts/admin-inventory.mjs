// Run at the repository root. Optional instrumentation writes only into a separate audit copy.
import ts from "typescript";
import { readFileSync, readdirSync, writeFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
const root = "src/app/admin";
const target = process.argv[2];
const inventory = [];
const functions = [];
for (const file of readdirSync(root).filter(name => name.endsWith(".tsx")).sort()) {
  const path = join(root, file);
  const source = readFileSync(path, "utf8");
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const changes = [];
  function visit(n) {
    const line = tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1;
    if (ts.isFunctionDeclaration(n) && n.body && n.name)
      functions.push({file,line,name:n.name.text});
    if (ts.isVariableDeclaration(n) && n.initializer) {
      let value = n.initializer;
      if (ts.isCallExpression(value) && value.expression.getText(tree) === "useCallback") value = value.arguments[0];
      if (value && (ts.isArrowFunction(value) || ts.isFunctionExpression(value)))
        functions.push({file,line,name:n.name.getText(tree)});
    }
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const tag = n.tagName.getText(tree);
      const props = Object.fromEntries(n.attributes.properties.filter(ts.isJsxAttribute).map(a =>
        [a.name.getText(tree), a.initializer?.getText(tree) || "true"]));
      if (["button","a","Link","input","select","textarea","summary"].includes(tag)
          || props.onClick || props.onDrop || props.onDragStart || props.onSubmit) {
        const id = "A"+String(inventory.length+1).padStart(3,"0");
        const children = ts.isJsxOpeningElement(n) ? n.parent.children.filter(ts.isJsxText).map(c => c.text.trim()).join(" ").trim() : "";
        const hint = props["aria-label"] || props.title || props.placeholder || children || props.value ||
          props.checked || props.href || props.onSubmit || props.onClick || props.onDrop || props.onDragStart || props.ref || tag;
        inventory.push({id,file,line,tag,hint:hint.replace(/\s+/g," ").slice(0,110),
          handlers:Object.keys(props).filter(k=>/^on[A-Z]/.test(k))});
        changes.push([n.tagName.getEnd(),' data-audit="'+id+'"']);
      }
    }
    ts.forEachChild(n,visit);
  }
  visit(tree);
  if (target) {
    const dest = join(target,path);
    if (realpathSync(dest) === realpathSync(path)) throw Error("Use a separate audit copy.");
    let copy = source;
    for (const [pos,attr] of changes.reverse()) copy = copy.slice(0,pos)+attr+copy.slice(pos);
    writeFileSync(dest,copy);
  }
}
console.log(JSON.stringify({inventory,functions}, null, 2));
