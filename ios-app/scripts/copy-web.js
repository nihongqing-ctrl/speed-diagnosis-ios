// 把 deploy/site 的静态资源复制到 www/，供 Capacitor 打包
const fs = require("fs");
const path = require("path");

const SRC = path.resolve(__dirname, "..", "..", "deploy", "site");
const DST = path.resolve(__dirname, "..", "www");

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else if (entry.isFile()) fs.copyFileSync(a, b);
  }
}

if (!fs.existsSync(SRC)) {
  console.error("找不到源目录：" + SRC);
  process.exit(1);
}
fs.rmSync(DST, { recursive: true, force: true });
copyDir(SRC, DST);
console.log("已复制到 " + DST);
