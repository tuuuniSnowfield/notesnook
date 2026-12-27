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

import { Button, Flex, Text } from "@theme-ui/components";
import {
  ArrowTopRight,
  CircleEmpty,
  DeleteForver,
  Eraser,
  Highlighter,
  Icon,
  Minus,
  Pen,
  Rectangle,
  TextTool,
  Undo
} from "../icons";
import type { PDFAnnotationTool } from "./annotation-types";

export const ANNOTATION_COLORS = [
  "#e03131",
  "#1971c2",
  "#2f9e44",
  "#f08c00",
  "#000000"
];

export const ANNOTATION_SIZES = [
  { title: "S", value: 0.004 },
  { title: "M", value: 0.008 },
  { title: "L", value: 0.015 }
];

const TOOL_GROUPS: {
  tools: { id: PDFAnnotationTool; title: string; icon: Icon }[];
}[] = [
  {
    tools: [
      { id: "pen", title: "Pen", icon: Pen },
      { id: "highlighter", title: "Highlighter", icon: Highlighter }
    ]
  },
  {
    tools: [
      { id: "rectangle", title: "Rectangle", icon: Rectangle },
      { id: "ellipse", title: "Ellipse", icon: CircleEmpty },
      { id: "line", title: "Line", icon: Minus },
      { id: "arrow", title: "Arrow", icon: ArrowTopRight }
    ]
  },
  {
    tools: [{ id: "text", title: "Text", icon: TextTool }]
  },
  {
    tools: [{ id: "eraser", title: "Eraser", icon: Eraser }]
  }
];

const groupStyle = {
  bg: "var(--background-secondary)",
  borderRadius: "default",
  overflow: "hidden",
  alignItems: "center",
  border: "1px solid var(--border)"
} as const;

export function AnnotationToolButton(props: {
  title: string;
  icon: Icon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const { title, icon: ToolIcon, active, disabled, onClick } = props;
  return (
    <Button
      variant="secondary"
      bg={active ? "hover" : "transparent"}
      title={title}
      disabled={disabled}
      onClick={onClick}
      sx={{
        borderRadius: 0,
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
        px: 2,
        py: 1,
        color: active ? "accent" : "icon"
      }}
    >
      <ToolIcon size={17} />
    </Button>
  );
}

export function AnnotationToolbar(props: {
  tool: PDFAnnotationTool;
  onToolChange: (tool: PDFAnnotationTool) => void;
  color: string;
  onColorChange: (color: string) => void;
  size: number;
  onSizeChange: (size: number) => void;
  canUndo: boolean;
  onUndo: () => void;
  onClearPage: () => void;
}) {
  const {
    tool,
    onToolChange,
    color,
    onColorChange,
    size,
    onSizeChange,
    canUndo,
    onUndo,
    onClearPage
  } = props;

  return (
    <Flex
      sx={{
        p: 1,
        pt: 0,
        gap: 1,
        alignItems: "center",
        flexWrap: "wrap"
      }}
    >
      {TOOL_GROUPS.map((group, groupIndex) => (
        <Flex key={groupIndex} sx={groupStyle}>
          {group.tools.map((t) => (
            <AnnotationToolButton
              key={t.id}
              title={t.title}
              icon={t.icon}
              active={tool === t.id}
              onClick={() => onToolChange(t.id)}
            />
          ))}
        </Flex>
      ))}
      <Flex sx={{ ...groupStyle, px: 1, gap: 1 }}>
        {ANNOTATION_COLORS.map((annotationColor) => (
          <Button
            key={annotationColor}
            title={annotationColor}
            onClick={() => onColorChange(annotationColor)}
            sx={{
              bg: annotationColor,
              width: 20,
              height: 20,
              minWidth: 20,
              p: 0,
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              outline:
                color === annotationColor
                  ? "2px solid var(--accent)"
                  : "1px solid var(--border)",
              outlineOffset: 1
            }}
          />
        ))}
      </Flex>
      <Flex sx={groupStyle}>
        {ANNOTATION_SIZES.map((annotationSize) => (
          <Button
            key={annotationSize.title}
            variant="secondary"
            bg="transparent"
            title={`Size ${annotationSize.title}`}
            onClick={() => onSizeChange(annotationSize.value)}
            sx={{
              borderRadius: 0,
              border: "none",
              px: 2,
              py: 1,
              cursor: "pointer",
              bg: size === annotationSize.value ? "hover" : "transparent"
            }}
          >
            <Text variant="body" sx={{ fontSize: "0.8rem" }}>
              {annotationSize.title}
            </Text>
          </Button>
        ))}
      </Flex>
      <Flex sx={groupStyle}>
        <AnnotationToolButton
          title="Undo"
          icon={Undo}
          disabled={!canUndo}
          onClick={onUndo}
        />
        <AnnotationToolButton
          title="Clear page"
          icon={DeleteForver}
          onClick={onClearPage}
        />
      </Flex>
    </Flex>
  );
}
