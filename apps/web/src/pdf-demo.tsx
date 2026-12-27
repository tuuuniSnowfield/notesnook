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
import { Button } from "@theme-ui/components";
import {
  AnnotationContext,
  AnnotationContextValue,
  annotationPlugin
} from "./components/pdf-preview/annotation-plugin";
import {
  AnnotationToolbar,
  ANNOTATION_COLORS,
  ANNOTATION_SIZES
} from "./components/pdf-preview/annotation-toolbar";
import {
  PDFAnnotations,
  PDFAnnotationTool,
  parsePDFAnnotations,
  serializePDFAnnotations
} from "./components/pdf-preview/annotation-types";

const STORAGE_KEY = "notesnook-pdf-annotation-demo";

function Demo() {
  const [isAnnotating, setIsAnnotating] = useState(true);
  const [tool, setTool] = useState<PDFAnnotationTool>("pen");
  const [color, setColor] = useState(ANNOTATION_COLORS[0]);
  const [size, setSize] = useState(ANNOTATION_SIZES[1].value);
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
      commitElement: (pageIndex, element) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: [...(prev.pages[pageIndex] ?? []), element]
          }
        }));
      },
      eraseElement: (pageIndex, elementIndex) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: (prev.pages[pageIndex] ?? []).filter(
              (_, index) => index !== elementIndex
            )
          }
        }));
      }
    }),
    [isAnnotating, tool, color, size, annotations]
  );

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory((prev) => prev.slice(0, -1));
    setAnnotations(previous);
  };

  const clearPage = () => {
    if (!annotations.pages[currentPage]?.length) return;
    setHistory((prev) => [...prev, annotations]);
    setAnnotations((prev) => ({
      ...prev,
      pages: { ...prev.pages, [currentPage]: [] }
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <div
        style={{
          padding: "8px 12px 0",
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap"
        }}
      >
        <strong>PDF Annotation Demo</strong>
        <Button
          variant="secondary"
          bg={isAnnotating ? "hover" : "transparent"}
          onClick={() => setIsAnnotating((prev) => !prev)}
          sx={{ borderRadius: "default", cursor: "pointer", px: 2, py: 1 }}
        >
          {isAnnotating ? "Annotate: ON" : "Annotate: OFF"}
        </Button>
        <Button
          variant="secondary"
          bg="transparent"
          onClick={() => {
            localStorage.removeItem(STORAGE_KEY);
            window.location.reload();
          }}
          sx={{ borderRadius: "default", cursor: "pointer", px: 2, py: 1 }}
        >
          Reset demo
        </Button>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#666" }}>
          Page {currentPage + 1} · strokes saved locally in your browser (no
          account needed)
        </span>
      </div>
      {isAnnotating && (
        <AnnotationToolbar
          tool={tool}
          onToolChange={setTool}
          color={color}
          onColorChange={setColor}
          size={size}
          onSizeChange={setSize}
          canUndo={history.length > 0}
          onUndo={undo}
          onClearPage={clearPage}
        />
      )}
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
