"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import type { Document } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Download,
  Trash2,
  FilePlus2,
  WandSparkles,
  Loader2,
  Feather,
  FileText,
  FileDown,
  Pencil,
  User,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { improveDocumentAction } from "@/app/actions";
import { ThemeToggle } from "./theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import Link from 'next/link';


export function DocumentEditorPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [editorTitle, setEditorTitle] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [selectedText, setSelectedText] = useState("");
  const [isAiLoading, startAiTransition] = useTransition();
  const [renamingDoc, setRenamingDoc] = useState<Document | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const savedDocs = localStorage.getItem("inkwell-documents");
      if (savedDocs) {
        const parsedDocs = JSON.parse(savedDocs) as Document[];
        setDocuments(parsedDocs);
        if (parsedDocs.length > 0) {
          setActiveDocumentId(parsedDocs[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to load documents from local storage", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not load documents from your browser's storage.",
      });
    }
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem("inkwell-documents", JSON.stringify(documents));
    } catch (error) {
      console.error("Failed to save documents to local storage", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not save documents to your browser's storage.",
      });
    }
  }, [documents, toast]);

  useEffect(() => {
    if (activeDocumentId) {
      const activeDoc = documents.find((doc) => doc.id === activeDocumentId);
      if (activeDoc) {
        setEditorTitle(activeDoc.title);
        setEditorContent(activeDoc.content);
      }
    } else {
      setEditorTitle("");
      setEditorContent("");
    }
  }, [activeDocumentId, documents]);

  const updateActiveDocument = (
    newTitle: string,
    newContent: string
  ) => {
    if (!activeDocumentId) return;
    setDocuments((prevDocs) =>
      prevDocs.map((doc) =>
        doc.id === activeDocumentId
          ? { ...doc, title: newTitle, content: newContent }
          : doc
      )
    );
  };
  
  useEffect(() => {
    const handler = setTimeout(() => {
      if(activeDocumentId) {
        updateActiveDocument(editorTitle, editorContent);
      }
    }, 1000);

    return () => {
      clearTimeout(handler);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorTitle, editorContent, activeDocumentId]);


  const handleNewDocument = () => {
    const newDoc: Document = {
      id: crypto.randomUUID(),
      title: "Untitled Document",
      content: "",
      createdAt: Date.now(),
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setActiveDocumentId(newDoc.id);
  };

  const handleSelectDocument = (id: string) => {
    setActiveDocumentId(id);
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    if (activeDocumentId === id) {
      setActiveDocumentId(documents.length > 1 ? documents.filter(d => d.id !== id)[0].id : null);
    }
  };

  const handleOpenRenameDialog = (doc: Document) => {
    setRenamingDoc(doc);
    setNewTitle(doc.title);
  };

  const handleRenameDocument = () => {
    if (!renamingDoc || !newTitle.trim()) return;
    setDocuments(docs => docs.map(d => d.id === renamingDoc.id ? {...d, title: newTitle.trim()} : d));
    setRenamingDoc(null);
    setNewTitle("");
    toast({
      title: "Success",
      description: "Document renamed.",
    });
  }

  const handleExport = (format: "txt" | "md") => {
    if (!activeDocumentId) return;
    const doc = documents.find((d) => d.id === activeDocumentId);
    if (!doc) return;
    const blob = new Blob([doc.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTextSelection = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      const text = textarea.value.substring(
        textarea.selectionStart,
        textarea.selectionEnd
      );
      setSelectedText(text);
    }
  };

  const handleImproveWithAi = () => {
    if (!selectedText) return;
    startAiTransition(async () => {
      try {
        const improvedText = await improveDocumentAction({
          selectedText,
          fullDocument: editorContent,
        });
        const textarea = textareaRef.current;
        if (textarea) {
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const newContent =
            editorContent.substring(0, start) +
            improvedText +
            editorContent.substring(end);
          setEditorContent(newContent);
          updateActiveDocument(editorTitle, newContent);
        }
        toast({
          title: "Success",
          description: "Text improved with AI.",
        });
      } catch (error) {
        console.error("AI improvement failed:", error);
        toast({
          variant: "destructive",
          title: "AI Error",
          description: "Could not improve text. Please try again.",
        });
      }
    });
  };

  const activeDocument = documents.find(doc => doc.id === activeDocumentId);

  return (
    <div className="flex h-screen bg-background text-foreground font-body">
      <aside className="w-80 h-full border-r border-border flex flex-col">
        <div className="p-4 flex items-center gap-2">
          <Feather className="text-primary" />
          <h1 className="text-2xl font-bold font-headline">Inkwell</h1>
        </div>
        <div className="p-4">
          <Button onClick={handleNewDocument} className="w-full">
            <FilePlus2 className="mr-2 h-4 w-4" />
            New Document
          </Button>
        </div>
        <Separator />
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {documents.map((doc) => (
              <Card
                key={doc.id}
                onClick={() => handleSelectDocument(doc.id)}
                className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                  doc.id === activeDocumentId ? "border-primary" : ""
                }`}
              >
                <CardContent className="p-3 flex justify-between items-center">
                  <div>
                    <p className="font-semibold truncate max-w-40">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(doc.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                           <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenRenameDialog(doc);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Rename document</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDocument(doc.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Delete document</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </aside>

      <main className="flex-1 flex flex-col h-screen">
        {activeDocumentId && activeDocument ? (
          <>
            <header className="flex items-center p-4 border-b border-border gap-4">
              <Input
                value={editorTitle}
                onChange={(e) => setEditorTitle(e.target.value)}
                placeholder="Document Title"
                className="text-lg font-headline flex-1 border-0 shadow-none focus-visible:ring-0"
              />
              <Button
                onClick={handleImproveWithAi}
                disabled={!selectedText || isAiLoading}
                variant="outline"
              >
                {isAiLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <WandSparkles className="mr-2 h-4 w-4" />
                )}
                Improve with AI
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handleExport("md")}>
                    <FileText className="mr-2 h-4 w-4" />
                    Markdown (.md)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("txt")}>
                    <FileDown className="mr-2 h-4 w-4" />
                    Text (.txt)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <ThemeToggle />
              <Link href="/profile">
                <Button variant="ghost" size="icon">
                  <User />
                </Button>
              </Link>
            </header>
            <div className="flex-1 p-4 bg-muted/20">
              <Textarea
                ref={textareaRef}
                value={editorContent}
                onChange={(e) => setEditorContent(e.target.value)}
                onSelect={handleTextSelection}
                placeholder="Start writing your document here..."
                className="w-full h-full p-6 text-base leading-relaxed bg-background rounded-lg shadow-inner resize-none focus-visible:ring-2 focus-visible:ring-primary/50"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
              <Card className="p-10">
                <CardHeader>
                  <CardTitle className="text-2xl font-headline">Welcome to Inkwell</CardTitle>
                  <CardDescription>
                    Your personal space for thoughts and ideas.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="mb-4">
                    Create a new document to get started.
                  </p>
                  <Button onClick={handleNewDocument}>
                    <FilePlus2 className="mr-2 h-4 w-4" />
                    Create Your First Document
                  </Button>
                </CardContent>
              </Card>
          </div>
        )}
      </main>

       <Dialog open={!!renamingDoc} onOpenChange={(isOpen) => !isOpen && setRenamingDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Document</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New document title"
              onKeyDown={(e) => e.key === 'Enter' && handleRenameDocument()}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={handleRenameDocument}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
