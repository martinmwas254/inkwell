'use server';

/**
 * @fileOverview A document improvement AI agent.
 *
 * - improveDocumentContent - A function that handles the document improvement process.
 * - ImproveDocumentContentInput - The input type for the improveDocumentContent function.
 * - ImproveDocumentContentOutput - The return type for the improveDocumentContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ImproveDocumentContentInputSchema = z.object({
  selectedText: z.string().describe('The text selected by the user to be improved.'),
  fullDocument: z.string().describe('The entire document content.'),
});
export type ImproveDocumentContentInput = z.infer<typeof ImproveDocumentContentInputSchema>;

const ImproveDocumentContentOutputSchema = z.object({
  improvedText: z.string().describe('The improved text based on the selected text.'),
});
export type ImproveDocumentContentOutput = z.infer<typeof ImproveDocumentContentOutputSchema>;

export async function improveDocumentContent(input: ImproveDocumentContentInput): Promise<ImproveDocumentContentOutput> {
  return improveDocumentContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'improveDocumentContentPrompt',
  input: {schema: ImproveDocumentContentInputSchema},
  output: {schema: ImproveDocumentContentOutputSchema},
  prompt: `You are an AI assistant designed to improve the quality of writing in a document.

You will receive a selected text from the document, and your task is to rewrite it, fix any spelling or grammar errors, suggest related information, and expand upon the content to make it better.

Selected Text: {{{selectedText}}}

Full Document: {{{fullDocument}}}

Improved Text:`, // Ensure the prompt concludes with the desired output.
});

const improveDocumentContentFlow = ai.defineFlow(
  {
    name: 'improveDocumentContentFlow',
    inputSchema: ImproveDocumentContentInputSchema,
    outputSchema: ImproveDocumentContentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
