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

import { Box, Text } from "@theme-ui/components";
import type { ReactNodeViewProps } from "@notesnook/editor";
import { Pen } from "../../components/icons";
import { sanitizeSvg } from "./types";
import type { DrawingAttributes } from "./types";

export function DrawingComponent(props: ReactNodeViewProps<DrawingAttributes>) {
  const { editor, node, selected, getPos } = props;
  const { svg } = node.attrs;
  const sanitized = sanitizeSvg(svg);

  return (
    <Box
      contentEditable={false}
      draggable="false"
      data-drag-handle
      onClick={() => {
        if (!editor.isEditable) return;
        editor.commands.setNodeSelection(getPos());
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
        },
        ":hover .drawing-edit-hint": {
          opacity: 1
        }
      }}
    >
      {sanitized ? (
        <Box
          dangerouslySetInnerHTML={{ __html: sanitized }}
          sx={{
            "& svg": {
              display: "block",
              width: "100%",
              height: "auto",
              maxHeight: 480
            }
          }}
        />
      ) : (
        <Text variant="body" sx={{ p: 3, color: "paragraph" }}>
          Empty drawing — click to edit
        </Text>
      )}
      {editor.isEditable && (
        <Box
          className="drawing-edit-hint"
          sx={{
            position: "absolute",
            top: 2,
            right: 2,
            display: "flex",
            alignItems: "center",
            gap: 1,
            px: 2,
            py: 1,
            borderRadius: "default",
            bg: "var(--background)",
            boxShadow: "menu",
            opacity: 0,
            transition: "opacity 0.15s",
            pointerEvents: "none"
          }}
        >
          <Pen size={14} />
          <Text variant="body" sx={{ fontSize: "0.75rem" }}>
            Click to edit
          </Text>
        </Box>
      )}
    </Box>
  );
}
