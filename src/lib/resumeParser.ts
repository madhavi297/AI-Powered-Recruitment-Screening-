import mammoth from "mammoth";
import { extractText } from "unpdf";

export interface ParsedResumeResult {
  text: string;
  fileName: string;
  fileType: string;
  charCount: number;
}

export async function parseResumeBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ParsedResumeResult> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    const uint8 = new Uint8Array(buffer);
    const result = await extractText(uint8, { mergePages: true });
    const text = (Array.isArray(result.text) ? result.text.join("\n") : result.text || "").trim();
    if (!text) {
      throw new Error(
        "Could not extract readable text from this PDF (it may be a scanned image PDF). Please paste your resume text or upload a text-based PDF/DOCX."
      );
    }
    return { text, fileName, fileType: "PDF", charCount: text.length };
  }

  if (
    lower.endsWith(".docx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value || "").trim();
    if (!text) {
      throw new Error("The uploaded DOCX file appears to be empty.");
    }
    return { text, fileName, fileType: "DOCX", charCount: text.length };
  }

  if (lower.endsWith(".txt") || lower.endsWith(".md") || mimeType.startsWith("text/")) {
    const text = buffer.toString("utf-8").trim();
    if (!text) {
      throw new Error("The uploaded text file is empty.");
    }
    return { text, fileName, fileType: "TXT", charCount: text.length };
  }

  throw new Error("Unsupported file format. Please upload a PDF, DOCX, or TXT resume.");
}
