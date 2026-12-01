import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Undo2,
} from "lucide-react";
import sanitizeHtml from "../utils/sanitizeHtml.js";

const BLOCKS = [
  ["Normal", "p"],
  ["Heading 1", "h1"],
  ["Heading 2", "h2"],
  ["Heading 3", "h3"],
  ["Heading 4", "h4"],
];

const FONTS = [
  ["Sans Serif", "Arial, Helvetica, sans-serif"],
  ["Serif", "Georgia, 'Times New Roman', serif"],
  ["Monospace", "'Courier New', Consolas, monospace"],
];

const SIZES = [
  ["10 pt", "2"],
  ["12 pt", "3"],
  ["14 pt", "4"],
  ["18 pt", "5"],
  ["24 pt", "6"],
  ["32 pt", "7"],
];

function ToolButton({ onClick, active = false, label, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`grid size-9 flex-none place-items-center rounded-lg transition-colors duration-150 ${
        active ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-hover hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-6 w-px flex-none self-center bg-line" />;
}

const selectClass =
  "h-9 flex-none rounded-lg border border-line bg-surface px-2.5 text-[13.5px] text-ink outline-none transition focus:border-brand";

/**
 * Screenshots jaisa rich text editor — formatting contentEditable par apply hoti hai
 * aur HTML string parent ko value/onChange se milti hai.
 */
export default function RichTextEditor({ value = "", onChange, placeholder = "Your text here..." }) {
  const editorRef = useRef(null);
  const savedRange = useRef(null);
  const colorRef = useRef(null);
  const highlightRef = useRef(null);
  const [codeMode, setCodeMode] = useState(false);
  const [active, setActive] = useState({});
  const [block, setBlock] = useState("p");
  const [font, setFont] = useState(FONTS[0][1]);
  const [size, setSize] = useState("12 pt");

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || codeMode) return;
    if (editor.innerHTML !== (value || "")) editor.innerHTML = value || "";
  }, [value, codeMode]);

  const emitChange = () => {
    if (editorRef.current) onChange(sanitizeHtml(editorRef.current.innerHTML));
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    const editor = editorRef.current;
    if (!editor || !selection || selection.rangeCount === 0) return;
    if (!editor.contains(selection.anchorNode)) return;
    savedRange.current = selection.getRangeAt(0).cloneRange();
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (!selection) return;
    if (savedRange.current) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
  };

  const refreshState = () => {
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        sup: document.queryCommandState("superscript"),
        sub: document.queryCommandState("subscript"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
        left: document.queryCommandState("justifyLeft"),
        center: document.queryCommandState("justifyCenter"),
        right: document.queryCommandState("justifyRight"),
        justify: document.queryCommandState("justifyFull"),
      });
    } catch {
      // ignore browsers that do not expose command state
    }
  };

  const exec = (command, argument = null) => {
    restoreSelection();
    document.execCommand("styleWithCSS", false, true);
    document.execCommand(command, false, argument);
    saveSelection();
    emitChange();
    refreshState();
  };

  const applyBlock = (event) => {
    const tag = event.target.value;
    setBlock(tag);
    exec("formatBlock", tag === "p" ? "<p>" : `<${tag}>`);
  };

  const applyFont = (event) => {
    const family = event.target.value;
    setFont(family);
    exec("fontName", family);
  };

  const applySize = (event) => {
    const label = event.target.value;
    setSize(label);
    const command = SIZES.find(([name]) => name === label)?.[1] || "3";
    exec("fontSize", command);
  };

  const addLink = () => {
    const url = window.prompt("Enter URL", "https://");
    if (url) exec("createLink", url);
  };

  const addImage = () => {
    const url = window.prompt("Enter image URL", "https://");
    if (url) exec("insertImage", url);
  };

  return (
    <div className="overflow-hidden rounded-xl bg-input ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-surface/70 px-2 py-2">
        <ToolButton onClick={() => exec("undo")} label="Undo">
          <Undo2 size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("redo")} label="Redo">
          <Redo2 size={17} />
        </ToolButton>
        <ToolButton
          onClick={() => setCodeMode((current) => !current)}
          active={codeMode}
          label="Code view"
        >
          <Code2 size={17} />
        </ToolButton>

        <Divider />

        <select value={block} onChange={applyBlock} aria-label="Text style" className={selectClass}>
          {BLOCKS.map(([label, tag]) => (
            <option key={tag} value={tag}>
              {label}
            </option>
          ))}
        </select>

        <select value={font} onChange={applyFont} aria-label="Font family" className={selectClass}>
          {FONTS.map(([label, family]) => (
            <option key={family} value={family}>
              {label}
            </option>
          ))}
        </select>

        <select value={size} onChange={applySize} aria-label="Font size" className={selectClass}>
          {SIZES.map(([label]) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </select>

        <Divider />

        <ToolButton onClick={() => exec("bold")} active={active.bold} label="Bold">
          <Bold size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("italic")} active={active.italic} label="Italic">
          <Italic size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("underline")} active={active.underline} label="Underline">
          <Underline size={17} />
        </ToolButton>
        <ToolButton
          onClick={() => exec("strikeThrough")}
          active={active.strike}
          label="Strikethrough"
        >
          <Strikethrough size={17} />
        </ToolButton>

        <Divider />

        <ToolButton
          onClick={() => exec("superscript")}
          active={active.sup}
          label="Superscript"
        >
          <Superscript size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("subscript")} active={active.sub} label="Subscript">
          <Subscript size={17} />
        </ToolButton>

        <Divider />

        <ToolButton
          onClick={() => colorRef.current?.click()}
          label="Text color"
          active={false}
        >
          <span className="relative grid place-items-center text-[15px] font-bold leading-none">
            A
            <span className="absolute -right-1.5 bottom-0 h-[3px] w-3 rounded-full bg-brand" />
          </span>
        </ToolButton>
        <input
          ref={colorRef}
          type="color"
          defaultValue="#000000"
          aria-label="Text color"
          onChange={(event) => exec("foreColor", event.target.value)}
          className="sr-only"
        />

        <ToolButton onClick={() => highlightRef.current?.click()} label="Highlight color">
          <Highlighter size={17} />
        </ToolButton>
        <input
          ref={highlightRef}
          type="color"
          defaultValue="#ffffff"
          aria-label="Highlight color"
          onChange={(event) => exec("hiliteColor", event.target.value)}
          className="sr-only"
        />

        <Divider />

        <ToolButton onClick={() => exec("insertUnorderedList")} active={active.ul} label="Bullet list">
          <List size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("insertOrderedList")} active={active.ol} label="Numbered list">
          <ListOrdered size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("outdent")} label="Decrease indent">
          <IndentDecrease size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("indent")} label="Increase indent">
          <IndentIncrease size={17} />
        </ToolButton>

        <Divider />

        <ToolButton onClick={() => exec("justifyLeft")} active={active.left} label="Align left">
          <AlignLeft size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("justifyCenter")} active={active.center} label="Align center">
          <AlignCenter size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("justifyRight")} active={active.right} label="Align right">
          <AlignRight size={17} />
        </ToolButton>
        <ToolButton onClick={() => exec("justifyFull")} active={active.justify} label="Justify">
          <AlignJustify size={17} />
        </ToolButton>

        <Divider />

        <ToolButton onClick={() => exec("removeFormat")} label="Clear formatting">
          <RemoveFormatting size={17} />
        </ToolButton>
        <ToolButton onClick={addLink} label="Insert link">
          <Link2 size={17} />
        </ToolButton>
        <ToolButton onClick={addImage} label="Insert image">
          <ImageIcon size={17} />
        </ToolButton>
      </div>

      {codeMode ? (
        <textarea
          value={value}
          onChange={(event) => onChange(sanitizeHtml(event.target.value))}
          aria-label="HTML source"
          spellCheck={false}
          className="h-[460px] w-full resize-none bg-surface px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          data-no-translate
          data-placeholder={placeholder}
          onInput={emitChange}
          onBlur={() => {
            saveSelection();
            emitChange();
          }}
          onKeyUp={() => {
            saveSelection();
            refreshState();
          }}
          onMouseUp={() => {
            saveSelection();
            refreshState();
          }}
          className="rich-editor min-h-[460px] w-full overflow-y-auto px-5 py-4 text-[14px] leading-relaxed text-ink outline-none"
        />
      )}
    </div>
  );
}
