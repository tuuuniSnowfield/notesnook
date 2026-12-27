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

import "@excalidraw/excalidraw/index.css";
import { Excalidraw, exportToSvg } from "@excalidraw/excalidraw";
import type {
  ExcalidrawScene,
  SceneElement
} from "../../extensions/drawing/types";

export type ExcalidrawEditorProps = {
  initialScene: ExcalidrawScene | null;
  onChange: (scene: ExcalidrawScene) => void;
};

export function ExcalidrawEditor(props: ExcalidrawEditorProps) {
  const { initialScene, onChange } = props;
  return (
    <Excalidraw
      initialData={{
        elements: (initialScene?.elements ?? []) as never,
        appState: {
          ...(initialScene?.appState ?? {}),
          viewBackgroundColor: "#ffffff"
        } as never,
        files: (initialScene?.files ?? {}) as never,
        scrollToContent: true
      }}
      onChange={(elements, appState, files) => {
        onChange({
          elements: elements as unknown as SceneElement[],
          appState: {
            viewBackgroundColor: appState.viewBackgroundColor,
            gridSize: appState.gridSize
          },
          files: files as Record<string, unknown>
        });
      }}
    />
  );
}

export async function exportSceneSnapshot(
  scene: ExcalidrawScene
): Promise<string> {
  const svg = await exportToSvg({
    elements: scene.elements as never,
    appState: {
      exportBackground: true,
      viewBackgroundColor:
        (scene.appState?.viewBackgroundColor as string) || "#ffffff"
    } as never,
    files: (scene.files ?? {}) as never,
    exportPadding: 10,
    skipInliningFonts: true
  });
  return new XMLSerializer().serializeToString(svg);
}
