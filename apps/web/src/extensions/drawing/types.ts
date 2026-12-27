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

export type DrawingAttributes = {
  scene: string;
  svg: string;
};

export type SceneElement = {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  [key: string]: unknown;
};

export type ExcalidrawScene = {
  type?: string;
  version?: number;
  source?: string;
  elements: SceneElement[];
  appState?: Record<string, unknown>;
  files?: Record<string, unknown>;
};

export function parseScene(scene: string | undefined): ExcalidrawScene | null {
  if (!scene) return null;
  try {
    const parsed = JSON.parse(scene) as ExcalidrawScene;
    if (!parsed || !Array.isArray(parsed.elements)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function serializeScene(scene: ExcalidrawScene): string {
  return JSON.stringify({
    type: "excalidraw",
    version: 2,
    source: "https://notesnook.com",
    elements: scene.elements,
    appState: scene.appState ?? {},
    files: scene.files ?? {}
  });
}

export function sanitizeSvg(svg: string | undefined): string {
  if (!svg) return "";
  const trimmed = svg.trim();
  if (!trimmed.startsWith("<svg")) return "";
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}
