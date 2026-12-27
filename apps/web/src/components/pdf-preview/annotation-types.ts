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

export type PDFAnnotationPoint = {
  x: number;
  y: number;
};

export type PDFStrokeElement = {
  kind: "stroke";
  tool: "pen" | "highlighter";
  color: string;
  size: number;
  points: PDFAnnotationPoint[];
};

export type PDFShapeKind = "rectangle" | "ellipse" | "line" | "arrow";

export type PDFShapeElement = {
  kind: "shape";
  shape: PDFShapeKind;
  color: string;
  size: number;
  from: PDFAnnotationPoint;
  to: PDFAnnotationPoint;
};

export type PDFTextElement = {
  kind: "text";
  text: string;
  color: string;
  size: number;
  x: number;
  y: number;
};

export type PDFAnnotationElement =
  | PDFStrokeElement
  | PDFShapeElement
  | PDFTextElement;

export type PDFAnnotationTool =
  | "pen"
  | "highlighter"
  | "eraser"
  | PDFShapeKind
  | "text";

export type PDFAnnotations = {
  version: 2;
  pages: Record<number, PDFAnnotationElement[]>;
};

export const EMPTY_PDF_ANNOTATIONS: PDFAnnotations = {
  version: 2,
  pages: {}
};

type LegacyStroke = {
  tool: string;
  color: string;
  size: number;
  points: PDFAnnotationPoint[];
};

export function parsePDFAnnotations(raw: string | undefined): PDFAnnotations {
  if (!raw) return EMPTY_PDF_ANNOTATIONS;
  try {
    const parsed = JSON.parse(raw) as {
      version?: number;
      pages?: Record<number, unknown[]>;
    };
    if (!parsed || typeof parsed.pages !== "object" || !parsed.pages) {
      return EMPTY_PDF_ANNOTATIONS;
    }
    if (parsed.version === 2) {
      return parsed as PDFAnnotations;
    }
    if (parsed.version === 1) {
      const pages: Record<number, PDFAnnotationElement[]> = {};
      for (const [page, strokes] of Object.entries(parsed.pages)) {
        pages[Number(page)] = (strokes as LegacyStroke[]).map((stroke) => ({
          kind: "stroke",
          tool: stroke.tool === "highlighter" ? "highlighter" : "pen",
          color: stroke.color,
          size: stroke.size,
          points: stroke.points
        }));
      }
      return { version: 2, pages };
    }
    return EMPTY_PDF_ANNOTATIONS;
  } catch {
    return EMPTY_PDF_ANNOTATIONS;
  }
}

export function serializePDFAnnotations(annotations: PDFAnnotations): string {
  return JSON.stringify(annotations);
}

export function strokeToPathData(
  stroke: PDFStrokeElement,
  width: number,
  height: number
): string {
  if (stroke.points.length === 0) return "";
  const points = stroke.points.map((point) => ({
    x: point.x * width,
    y: point.y * height
  }));
  if (points.length === 1) {
    const { x, y } = points[0];
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}
