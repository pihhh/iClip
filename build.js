// node build.js     把 src/ 打包成 jinsb-plugins.json（jinsb 添加的就是这个文件）
const fs = require("fs"), path = require("path"), at = (...p) => path.join(__dirname, ...p), json = p => JSON.parse(fs.readFileSync(p, "utf8"));
const packages = fs.readdirSync(at("src", "tweaks")).map(name => ({ ...json(at("src", "tweaks", name, "package.json")), script: fs.readFileSync(at("src", "tweaks", name, "tweak.js"), "utf8") }));
fs.writeFileSync(at("jinsb-plugins.json"), JSON.stringify({ ...json(at("src", "source.json")), packages }, null, 1) + "\n");
console.log(packages.map(p => p.name + " " + p.version).join(", "));
