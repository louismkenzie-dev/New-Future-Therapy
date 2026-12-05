// expo-widgets 58.0.31 builds a small "layout registry" bundle during the iOS
// build. Its Metro config stubs every bare module name as empty, including
// Expo's virtual module system "metro:runtime/polyfills/require", so the
// bundle has no `__d` and the Xcode build fails with "__d is not defined".
// This lets that virtual module resolve normally. Safe to run repeatedly;
// remove once expo-widgets ships a fix.
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "node_modules", "expo-widgets", "layout-registry.metro.config.js");
if (!fs.existsSync(file)) process.exit(0);

const source = fs.readFileSync(file, "utf8");
const before = "    if (isFileSpecifier(moduleName)) {";
const after = "    if (isFileSpecifier(moduleName) || moduleName.startsWith('metro:')) {";
if (source.includes(after)) process.exit(0);
if (!source.includes(before)) {
  console.warn("patch-expo-widgets: expected line not found; check whether expo-widgets has changed.");
  process.exit(0);
}
fs.writeFileSync(file, source.replace(before, after));
console.log("patch-expo-widgets: patched layout-registry.metro.config.js");
