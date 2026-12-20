"use client";

import ImageNode from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input } from "@/components/ui/input";

function LinkDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const apply = () => {
    const href = url.trim();
    if (!href) { editor.chain().focus().extendMarkRange("link").unsetLink().run(); return onClose(); }
    if (!/^(https?:\/\/|mailto:|\/(?!\/))/.test(href)) return setError("Start with https:// or use a page on this site such as /packages");
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link")) chain.insertContent([{ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }]).run();
    else chain.setLink({ href }).run();
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }} title="Link">
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); apply(); }}>
        <Field label="Address" hint="Leave empty to remove the link." error={error}><Input value={url} onChange={(e) => { setUrl(e.target.value); setError(""); }} onFocus={() => { if (!url) setUrl((editor.getAttributes("link").href as string) ?? ""); }} placeholder="https://" /></Field>
        <Button type="submit" className="justify-self-start">Save link</Button>
      </form>
    </Dialog>
  );
}

function PictureDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [shot, setShot] = useState<{ ref: string; url: string }[]>([]);
  const [alt, setAlt] = useState("");
  const close = () => { setShot([]); setAlt(""); onClose(); };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }} title="Add a picture">
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (!shot[0]) return; editor.chain().focus().setImage({ src: shot[0].url, alt: alt.trim() }).run(); close(); }}>
        <ImageUpload label="Picture" purpose="news" value={shot} onChange={setShot} />
        <Field label="What does it show?" hint="Read out to people who cannot see the picture."><Input value={alt} maxLength={160} onChange={(e) => setAlt(e.target.value)} /></Field>
        <Button type="submit" disabled={!shot.length} className="justify-self-start">Add to the post</Button>
      </form>
    </Dialog>
  );
}

function Tool({ icon: I, label, on, disabled, run }: { icon: LucideIcon; label: string; on?: boolean; disabled?: boolean; run: () => void }) {
  return <button type="button" title={label} aria-label={label} aria-pressed={on} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={run} className="press grid h-10 w-10 place-items-center text-text/80 hover:bg-chrome-1/10 hover:text-text disabled:opacity-35 aria-pressed:bg-chrome-1 aria-pressed:text-void"><I className="h-[1.1rem] w-[1.1rem]" aria-hidden /></button>;
}

interface RichTextProps { value: string; onChange: (html: string) => void; label: string; error?: string }

export function RichText({ value, onChange, label, error }: RichTextProps) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, protocols: ["https", "mailto"], HTMLAttributes: { target: null, rel: "noopener noreferrer" } } }), ImageNode],
    content: value, immediatelyRender: false, onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
    editorProps: { attributes: { class: "prose prose-onyx max-w-none min-h-[360px] px-5 py-5 text-[1.05rem] leading-[1.7] focus:outline-none prose-img:w-full", "aria-label": label, role: "textbox", "aria-multiline": "true" } },
  });
  // The editor only exists in the browser, so the first paint is a block of the same height.
  return editor ? <Desk editor={editor} label={label} error={error} /> : <div className="h-[420px] animate-pulse border bg-black" aria-hidden />;
}

/** Mounted once the editor exists: useEditorState keeps its first answer until the next keystroke, so it must never start from nothing. */
function Desk({ editor, label, error }: { editor: Editor; label: string; error?: string }) {
  const [dialog, setDialog] = useState<"link" | "image" | null>(null);
  const s = useEditorState({ editor, selector: ({ editor: e }) => ({ bold: e.isActive("bold"), italic: e.isActive("italic"), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"), undo: e.can().undo(), redo: e.can().redo() }) });
  const c = () => editor.chain().focus();
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="border border-chrome-1/20 bg-void focus-within:border-violet">
        <div role="toolbar" aria-label="Formatting" className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b bg-panel p-1">
          <Tool icon={Bold} label="Bold" on={s.bold} run={() => c().toggleBold().run()} /><Tool icon={Italic} label="Italic" on={s.italic} run={() => c().toggleItalic().run()} />
          <Tool icon={Heading2} label="Heading" on={s.h2} run={() => c().toggleHeading({ level: 2 }).run()} /><Tool icon={Heading3} label="Small heading" on={s.h3} run={() => c().toggleHeading({ level: 3 }).run()} />
          <Tool icon={List} label="Bullet list" on={s.ul} run={() => c().toggleBulletList().run()} /><Tool icon={ListOrdered} label="Numbered list" on={s.ol} run={() => c().toggleOrderedList().run()} /><Tool icon={Quote} label="Quote" on={s.quote} run={() => c().toggleBlockquote().run()} />
          <Tool icon={Link2} label="Link" on={s.link} run={() => setDialog("link")} /><Tool icon={ImagePlus} label="Picture" run={() => setDialog("image")} />
          <span className="flex-1" /><Tool icon={Undo2} label="Undo" disabled={!s.undo} run={() => c().undo().run()} /><Tool icon={Redo2} label="Redo" disabled={!s.redo} run={() => c().redo().run()} />
        </div>
        <EditorContent editor={editor} />
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs font-medium text-danger brightness-125">{error}</p>}
      <LinkDialog key={dialog === "link" ? "open" : "closed"} editor={editor} open={dialog === "link"} onClose={() => setDialog(null)} /><PictureDialog editor={editor} open={dialog === "image"} onClose={() => setDialog(null)} />
    </div>
  );
}
