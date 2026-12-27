/*
This file is part of the Notesnook project (https://notesnook.com/)

Copyright (C) 2023 Streetwriters (Private) Limited

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";
import { Worker, Viewer } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";
import {
  AnnotationContext,
  AnnotationContextValue,
  annotationPlugin
} from "./components/pdf-preview/annotation-plugin";
import {
  PDFAnnotations,
  PDFAnnotationTool,
  parsePDFAnnotations,
  serializePDFAnnotations
} from "./components/pdf-preview/annotation-types";

const STORAGE_KEY = "notesnook-pdf-annotation-demo";
const COLORS = ["#e03131", "#1971c2", "#2f9e44", "#f08c00", "#000000"];
const SIZES = [
  { title: "S", value: 0.004 },
  { title: "M", value: 0.008 },
  { title: "L", value: 0.015 }
];

function Demo() {
  const [isAnnotating, setIsAnnotating] = useState(true);
  const [tool, setTool] = useState<PDFAnnotationTool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1].value);
  const [currentPage, setCurrentPage] = useState(0);
  const [annotations, setAnnotations] = useState<PDFAnnotations>(() =>
    parsePDFAnnotations(localStorage.getItem(STORAGE_KEY) || undefined)
  );
  const [history, setHistory] = useState<PDFAnnotations[]>([]);

  const plugin = useMemo(() => annotationPlugin(), []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, serializePDFAnnotations(annotations));
  }, [annotations]);

  const context = useMemo<AnnotationContextValue>(
    () => ({
      isActive: isAnnotating,
      tool,
      color,
      size,
      annotations,
      commitStroke: (pageIndex, stroke) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: [...(prev.pages[pageIndex] ?? []), stroke]
          }
        }));
      },
      eraseStroke: (pageIndex, strokeIndex) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: (prev.pages[pageIndex] ?? []).filter(
              (_, index) => index !== strokeIndex
            )
          }
        }));
      }
    }),
    [isAnnotating, tool, color, size, annotations]
  );

  const buttonStyle = (active: boolean): React.CSSProperties => ({
    padding: "6px 12px",
    marginRight: 6,
    border: "1px solid #ccc",
    borderRadius: 4,
    background: active ? "#dbeafe" : "#fff",
    cursor: "pointer",
    fontSize: 13
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <div
        style={{
          padding: "8px 12px",
          borderBottom: "1px solid #ddd",
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 4
        }}
      >
        <strong style={{ marginRight: 12 }}>PDF Annotation Demo</strong>
        <button
          style={buttonStyle(isAnnotating)}
          onClick={() => setIsAnnotating((prev) => !prev)}
        >
          {isAnnotating ? "Annotate: ON" : "Annotate: OFF"}
        </button>
        <button
          style={buttonStyle(tool === "pen")}
          onClick={() => setTool("pen")}
        >
          Pen
        </button>
        <button
          style={buttonStyle(tool === "highlighter")}
          onClick={() => setTool("highlighter")}
        >
          Highlighter
        </button>
        <button
          style={buttonStyle(tool === "eraser")}
          onClick={() => setTool("eraser")}
        >
          Eraser
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            title={c}
            onClick={() => setColor(c)}
            style={{
              width: 22,
              height: 22,
              marginRight: 4,
              borderRadius: "50%",
              border: color === c ? "2px solid #1971c2" : "1px solid #999",
              background: c,
              cursor: "pointer"
            }}
          />
        ))}
        {SIZES.map((s) => (
          <button
            key={s.title}
            style={buttonStyle(size === s.value)}
            onClick={() => setSize(s.value)}
          >
            {s.title}
          </button>
        ))}
        <button
          style={buttonStyle(false)}
          disabled={history.length === 0}
          onClick={() => {
            const previous = history[history.length - 1];
            if (!previous) return;
            setHistory((prev) => prev.slice(0, -1));
            setAnnotations(previous);
          }}
        >
          Undo
        </button>
        <button
          style={buttonStyle(false)}
          onClick={() => {
            if (!annotations.pages[currentPage]?.length) return;
            setHistory((prev) => [...prev, annotations]);
            setAnnotations((prev) => ({
              ...prev,
              pages: { ...prev.pages, [currentPage]: [] }
            }));
          }}
        >
          Clear page
        </button>
        <button
          style={buttonStyle(false)}
          onClick={() => {
            localStorage.removeItem(STORAGE_KEY);
            window.location.reload();
          }}
        >
          Reset demo
        </button>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#666" }}>
          Page {currentPage + 1} · strokes saved locally in your browser (no
          account needed)
        </span>
      </div>
      <div style={{ flex: 1, overflow: "hidden" }}>
        <AnnotationContext.Provider value={context}>
          <Worker workerUrl="/pdf.worker.min.js">
            <Viewer
              fileUrl="/pdf-demo-sample.pdf"
              plugins={[plugin]}
              onPageChange={(e) => setCurrentPage(e.currentPage - 1)}
            />
          </Worker>
        </AnnotationContext.Provider>
      </div>
    </div>
  );
}

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<Demo />);
}
