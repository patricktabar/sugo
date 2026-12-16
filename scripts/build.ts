import { chmod, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const result = await Bun.build({
  entrypoints: ["./src/cli.ts"],
  outdir: "./dist",
  target: "node",
  naming: "cli.[ext]",
});

if (!result.success) {
  throw new Error(`build failed:\n${result.logs.map(String).join("\n")}`);
}

let entry = join("dist", "cli.js");
try {
  await readFile(entry);
} catch {
  const files = await readdir("dist");
  const built = files.find((f) => f.startsWith("cli."));
  if (!built) throw new Error("build failed: no cli entry produced in dist/");
  await rename(join("dist", built), entry);
}

const shebang = "#!/usr/bin/env node";
const content = await readFile(entry, "utf8");
if (!content.startsWith(shebang)) {
  await writeFile(entry, `${shebang}\n${content}`);
}
await chmod(entry, 0o755);
