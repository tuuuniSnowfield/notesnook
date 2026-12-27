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

import { Box } from "@theme-ui/components";
import { ReactNodeViewProps } from "../react/index.js";
import { DrawingAttributes, parseStrokes, strokeToPathData } from "./types.js";

export function DrawingComponent(props: ReactNodeViewProps<DrawingAttributes>) {
  const { editor, node, selected, getPos } = props;
  const { strokes, width, height } = node.attrs;
  const parsedStrokes = parseStrokes(strokes);

  return (
    <Box
      contentEditable={false}
      draggable="false"
      data-drag-handle
      onClick={() => {
        if (!editor.isEditable) return;
        const pos = getPos();
        editor.commands.setNodeSelection(pos);
        editor.storage.editDrawing?.(node.attrs);
      }}
      sx={{
        position: "relative",
        userSelect: "none",
        my: 2,
        borderRadius: "default",
        border: "1px solid var(--border)",
        borderColor: selected ? "accent" : "border",
        bg: "var(--background-secondary)",
        cursor: editor.isEditable ? "pointer" : "default",
        overflow: "hidden",
        ":hover": {
          borderColor: "accent"
        }
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          maxHeight: 500
        }}
      >
        {parsedStrokes.map((stroke, index) => (
          <path
            key={index}
            d={strokeToPathData(stroke)}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.size}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={stroke.tool === "highlighter" ? 0.4 : 1}
          />
        ))}
      </svg>
    </Box>
  );
}
