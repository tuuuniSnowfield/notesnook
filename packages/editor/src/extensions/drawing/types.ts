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

export type DrawingPoint = {
  x: number;
  y: number;
};

export type DrawingTool = "pen" | "highlighter" | "eraser";

export type DrawingStroke = {
  tool: DrawingTool;
  color: string;
  size: number;
  points: DrawingPoint[];
};

export type DrawingAttributes = {
  strokes: string;
  width: number;
  height: number;
};

export function parseStrokes(strokes: string | undefined): DrawingStroke[] {
  if (!strokes) return [];
  try {
    const parsed = JSON.parse(strokes);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function serializeStrokes(strokes: DrawingStroke[]): string {
  return JSON.stringify(strokes);
}

export function strokeToPathData(stroke: DrawingStroke): string {
  if (stroke.points.length === 0) return "";
  if (stroke.points.length === 1) {
    const { x, y } = stroke.points[0];
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }
  return stroke.points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");
}
