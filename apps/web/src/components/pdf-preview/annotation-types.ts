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

export type PDFAnnotationTool = "pen" | "highlighter" | "eraser";

export type PDFAnnotationPoint = {
  x: number;
  y: number;
};

export type PDFAnnotationStroke = {
  tool: PDFAnnotationTool;
  color: string;
  size: number;
  points: PDFAnnotationPoint[];
};

export type PDFAnnotations = {
  version: 1;
  pages: Record<number, PDFAnnotationStroke[]>;
};

export const EMPTY_PDF_ANNOTATIONS: PDFAnnotations = {
  version: 1,
  pages: {}
};

export function parsePDFAnnotations(raw: string | undefined): PDFAnnotations {
  if (!raw) return EMPTY_PDF_ANNOTATIONS;
  try {
    const parsed = JSON.parse(raw) as PDFAnnotations;
    if (parsed?.version !== 1 || typeof parsed.pages !== "object") {
      return EMPTY_PDF_ANNOTATIONS;
    }
    return parsed;
  } catch {
    return EMPTY_PDF_ANNOTATIONS;
  }
}

export function serializePDFAnnotations(annotations: PDFAnnotations): string {
  return JSON.stringify(annotations);
}

export function strokeToPathData(
  stroke: PDFAnnotationStroke,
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
