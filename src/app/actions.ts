"use server";

import {
  improveDocumentContent,
  type ImproveDocumentContentInput,
} from "@/ai/flows/improve-document-content";

export async function improveDocumentAction(
  input: ImproveDocumentContentInput
) {
  const { improvedText } = await improveDocumentContent(input);
  return improvedText;
}
