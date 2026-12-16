import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  INSTRUCTION_FILES,
  SKILL_NAMES,
  SKILLS_DIR,
  injectGovernance,
} from "./templates";

export interface InitResult {
  dir: string;
  specsDir: string;
  skillsInstalled: string[];
  instructionFiles: string[];
}

async function isRegularFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

export async function init(dir: string): Promise<InitResult> {
  const specsDir = join(dir, "sugo.specs");
  await mkdir(specsDir, { recursive: true });
  const gitkeep = join(specsDir, ".gitkeep");
  if (!(await isRegularFile(gitkeep))) {
    await writeFile(gitkeep, "");
  }

  const skillsInstalled: string[] = [];
  for (const name of SKILL_NAMES) {
    let content: string;
    try {
      content = await readFile(new URL(`${name}/SKILL.md`, SKILLS_DIR), "utf8");
    } catch {
      throw new Error("skills directory not found next to dist/; package incomplete");
    }
    const targetDir = join(dir, ".agents", "skills", name);
    await mkdir(targetDir, { recursive: true });
    await writeFile(join(targetDir, "SKILL.md"), content);
    skillsInstalled.push(name);
  }

  const existing: string[] = [];
  for (const file of INSTRUCTION_FILES) {
    if (await isRegularFile(join(dir, file))) existing.push(file);
  }
  const targets = existing.length > 0 ? existing : ["AGENTS.md"];
  for (const file of targets) {
    const path = join(dir, file);
    let content = "";
    if (await isRegularFile(path)) {
      content = await readFile(path, "utf8");
    }
    await writeFile(path, injectGovernance(content));
  }

  return {
    dir,
    specsDir,
    skillsInstalled,
    instructionFiles: targets,
  };
}
