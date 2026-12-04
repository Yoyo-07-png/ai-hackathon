import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import ExcelJS from "exceljs";
import type { ExtractionStatus, FileRole } from "@/lib/domain";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const MAX_ZIP_BYTES = 25 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 45 * 1024 * 1024;
export const MAX_FILES = 12;

const allowedExtensions = new Set([
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "png",
  "jpg",
  "jpeg",
  "zip",
]);
const textArchiveExtensions = new Set([
  "txt",
  "md",
  "py",
  "js",
  "jsx",
  "ts",
  "tsx",
  "html",
  "css",
  "json",
  "xml",
  "java",
  "c",
  "cpp",
  "h",
  "cs",
  "sql",
  "sh",
  "yml",
  "yaml",
]);
export type ParsedUpload = {
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  role: FileRole;
  buffer: Buffer;
};

export type ExtractedDocument = {
  status: ExtractionStatus;
  text: string | null;
  message: string | null;
  pageCount: number | null;
};

export function extensionOf(name: string) {
  return path.extname(name).slice(1).toLowerCase();
}

export function validateFileSignature(extension: string, buffer: Buffer) {
  if (extension === "pdf") return buffer.subarray(0, 5).toString() === "%PDF-";
  if (extension === "png")
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (extension === "jpg" || extension === "jpeg")
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (["docx", "pptx", "xlsx", "zip"].includes(extension))
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  return false;
}

export function isAllowedExtension(extension: string) {
  return allowedExtensions.has(extension);
}

function decodeXmlText(xml: string) {
  return [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)]
    .map((match) =>
      match[1]
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'"),
    )
    .join(" ");
}

async function extractZipProject(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files)
    .filter((entry) => !entry.dir && !entry.name.startsWith("__MACOSX/"))
    .filter((entry) => textArchiveExtensions.has(extensionOf(entry.name)));
  if (entries.length > 150) throw new Error("The project archive contains too many text files.");

  const declaredBytes = entries.reduce((sum, entry) => {
    const data = (entry as JSZip.JSZipObject & { _data?: { uncompressedSize?: number } })._data;
    return sum + (data?.uncompressedSize ?? 0);
  }, 0);
  if (declaredBytes > 5 * 1024 * 1024)
    throw new Error("The text files in this archive exceed the 5 MB extraction limit.");

  const blocks: string[] = [];
  for (const entry of entries) {
    const content = await entry.async("string");
    if (content.includes("\u0000")) continue;
    blocks.push(`\n--- ${entry.name} ---\n${content.slice(0, 12000)}`);
  }
  return blocks.join("\n").slice(0, 100000);
}

export async function extractDocument(
  extension: string,
  buffer: Buffer,
): Promise<ExtractedDocument> {
  try {
    if (extension === "pdf") {
      const parser = new PDFParse({ data: buffer });
      try {
        const parsed = await parser.getText();
        const text = parsed.pages
          .map((page) => `Page ${page.num}:\n${page.text}`)
          .join("\n\n")
          .trim();
        return {
          status: text ? "EXTRACTED" : "UNSUPPORTED",
          text: text || null,
          message: text ? null : "No selectable text was found in this PDF.",
          pageCount: parsed.total,
        };
      } finally {
        await parser.destroy();
      }
    }

    if (extension === "docx") {
      const parsed = await mammoth.extractRawText({ buffer });
      return {
        status: parsed.value.trim() ? "EXTRACTED" : "UNSUPPORTED",
        text: parsed.value.trim() || null,
        message: parsed.value.trim() ? null : "No text was found in this Word document.",
        pageCount: null,
      };
    }

    if (extension === "pptx") {
      const zip = await JSZip.loadAsync(buffer);
      const slides = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
      const slideText = await Promise.all(
        slides.map(async (name, index) => {
          const xml = await zip.files[name].async("string");
          return `Slide ${index + 1}: ${decodeXmlText(xml)}`;
        }),
      );
      const text = slideText.join("\n").trim();
      return {
        status: text ? "EXTRACTED" : "UNSUPPORTED",
        text: text || null,
        message: text ? null : "No readable slide text was found.",
        pageCount: slides.length || null,
      };
    }

    if (extension === "xlsx") {
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = new ArrayBuffer(buffer.byteLength);
      new Uint8Array(arrayBuffer).set(buffer);
      await workbook.xlsx.load(arrayBuffer);
      const text = workbook.worksheets.map((sheet) => {
        const rows: string[] = [];
        sheet.eachRow((row) => {
          const cells: string[] = [];
          row.eachCell({ includeEmpty: true }, (cell) => cells.push(cell.text));
          if (cells.some(Boolean)) rows.push(cells.join("\t"));
        });
        return `Sheet: ${sheet.name}\n${rows.join("\n")}`;
      })
        .join("\n\n")
        .trim();
      return {
        status: text ? "EXTRACTED" : "UNSUPPORTED",
        text: text || null,
        message: text ? null : "No readable worksheet content was found.",
        pageCount: workbook.worksheets.length || null,
      };
    }

    if (extension === "zip") {
      const text = await extractZipProject(buffer);
      return {
        status: text.trim() ? "EXTRACTED" : "UNSUPPORTED",
        text: text.trim() || null,
        message: text.trim()
          ? null
          : "No supported source-code or text files were found in this project archive.",
        pageCount: null,
      };
    }

    return {
      status: "UNSUPPORTED",
      text: null,
      message: "Image text extraction is not configured. Add OCR support to analyze this file.",
      pageCount: null,
    };
  } catch (error) {
    return {
      status: "FAILED",
      text: null,
      message: error instanceof Error ? error.message : "The file could not be extracted.",
      pageCount: null,
    };
  }
}

export function uploadRoot() {
  return path.resolve(
    /*turbopackIgnore: true*/
    process.env.UPLOAD_DIR || path.join(process.cwd(), ".data", "uploads"),
  );
}

export async function persistUpload(assignmentId: string, file: ParsedUpload) {
  const relativePath = path.join(
    /*turbopackIgnore: true*/
    assignmentId,
    `${randomUUID()}.${file.extension}`,
  );
  const absolutePath = path.join(
    /*turbopackIgnore: true*/
    uploadRoot(),
    relativePath,
  );
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, file.buffer, { flag: "wx" });
  return relativePath;
}

export async function removeStoredFile(relativePath: string) {
  const root = uploadRoot();
  const absolutePath = path.resolve(
    /*turbopackIgnore: true*/
    root,
    relativePath,
  );
  if (!absolutePath.startsWith(`${root}${path.sep}`)) {
    throw new Error("Refusing to delete a file outside the upload directory.");
  }
  await unlink(absolutePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}
