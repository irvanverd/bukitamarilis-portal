import { promises as fs } from "node:fs";
import path from "node:path";

const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
const MAX_KNOWLEDGE_CHARS = 8000;

export async function getKnowledgeContext(): Promise<string> {
  try {
    const names = (await fs.readdir(KNOWLEDGE_DIR))
      .filter((name) => name.toLowerCase().endsWith(".md"))
      .sort((a, b) => a.localeCompare(b, "id"));

    const documents: string[] = [];
    let total = 0;

    for (const name of names) {
      const content = await fs.readFile(path.join(KNOWLEDGE_DIR, name), "utf8");
      const section = `\\n\\n## FILE: ${name}\\n${content.trim()}`;
      const remaining = MAX_KNOWLEDGE_CHARS - total;
      if (remaining <= 0) break;
      if (section.length > remaining) {
        if (remaining > 300) documents.push(section.slice(0, remaining));
        break;
      }
      documents.push(section);
      total += section.length;
    }
    return documents.join("\\n");
  } catch (error) {
    console.error("Cannot read MyAmarilis knowledge files:", error);
    return "Knowledge base belum tersedia. Jangan mengarang informasi.";
  }
}
