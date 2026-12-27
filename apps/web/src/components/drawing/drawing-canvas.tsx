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

import { useRef, useState } from "react";
import { Box, Button, Flex, Text } from "@theme-ui/components";
import {
  parseStrokes,
  strokeToPathData,
  type DrawingStroke,
  type DrawingTool
} from "@notesnook/editor";
import { Pen, Highlighter, Eraser, Undo, DeleteForver } from "../icons";

const DRAWING_COLORS = ["#e03131", "#1971c2", "#2f9e44", "#f08c00", "#000000"];
const DRAWING_SIZES = [
  { title: "S", value: 4 },
  { title: "M", value: 8 },
  { title: "L", value: 16 }
];

export type DrawingCanvasProps = {
  strokes: string;
  onChange: (strokes: string) => void;
  width: number;
  height: number;
};

export function DrawingCanvas(props: DrawingCanvasProps) {
  const { strokes: strokesJson, onChange, width, height } = props;
  const strokes = parseStrokes(strokesJson);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tool, setTool] = useState<DrawingTool>("pen");
  const [color, setColor] = useState(DRAWING_COLORS[4]);
  const [size, setSize] = useState(DRAWING_SIZES[1].value);
  const [currentStroke, setCurrentStroke] = useState<DrawingStroke | null>(
    null
  );

  const commit = (next: DrawingStroke[]) => {
    onChange(JSON.stringify(next));
  };

  const getPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height
    };
  };

  const renderStroke = (
    stroke: DrawingStroke,
    key: number,
    interactive: boolean
  ) => {
    const pathData = strokeToPathData(stroke);
    return (
      <g key={key}>
        <path
          d={pathData}
          fill="none"
          stroke={stroke.color}
          strokeWidth={stroke.size}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={stroke.tool === "highlighter" ? 0.4 : 1}
          pointerEvents="none"
        />
        {interactive && tool === "eraser" && (
          <path
            d={pathData}
            fill="none"
            stroke="transparent"
            strokeWidth={stroke.size + 12}
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="stroke"
            style={{ cursor: "pointer" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              commit(strokes.filter((_, index) => index !== key));
            }}
          />
        )}
      </g>
    );
  };

  return (
    <Flex sx={{ flexDirection: "column", gap: 2 }}>
      <Flex sx={{ gap: 1, alignItems: "center", flexWrap: "wrap" }}>
        <Flex
          sx={{
            bg: "var(--background-secondary)",
            borderRadius: "default",
            overflow: "hidden",
            alignItems: "center"
          }}
        >
          <ToolButton
            icon={Pen}
            title="Pen"
            toggled={tool === "pen"}
            onClick={() => setTool("pen")}
          />
          <ToolButton
            icon={Highlighter}
            title="Highlighter"
            toggled={tool === "highlighter"}
            onClick={() => setTool("highlighter")}
          />
          <ToolButton
            icon={Eraser}
            title="Eraser"
            toggled={tool === "eraser"}
            onClick={() => setTool("eraser")}
          />
        </Flex>
        <Flex
          sx={{
            bg: "var(--background-secondary)",
            borderRadius: "default",
            alignItems: "center",
            px: 1,
            gap: 1
          }}
        >
          {DRAWING_COLORS.map((strokeColor) => (
            <Button
              key={strokeColor}
              title={strokeColor}
              onClick={() => setColor(strokeColor)}
              sx={{
                bg: strokeColor,
                width: 20,
                height: 20,
                minWidth: 20,
                p: 0,
                borderRadius: "50%",
                cursor: "pointer",
                outline:
                  color === strokeColor ? "2px solid var(--accent)" : "none",
                outlineOffset: 1
              }}
            />
          ))}
        </Flex>
        <Flex
          sx={{
            bg: "var(--background-secondary)",
            borderRadius: "default",
            overflow: "hidden",
            alignItems: "center"
          }}
        >
          {DRAWING_SIZES.map((strokeSize) => (
            <Button
              key={strokeSize.title}
              variant="secondary"
              bg="transparent"
              title={`Size ${strokeSize.title}`}
              onClick={() => setSize(strokeSize.value)}
              sx={{
                borderRadius: 0,
                px: 2,
                cursor: "pointer",
                bg: size === strokeSize.value ? "hover" : "transparent"
              }}
            >
              <Text variant="body">{strokeSize.title}</Text>
            </Button>
          ))}
        </Flex>
        <Flex
          sx={{
            bg: "var(--background-secondary)",
            borderRadius: "default",
            overflow: "hidden",
            alignItems: "center"
          }}
        >
          <ToolButton
            icon={Undo}
            title="Undo"
            disabled={strokes.length === 0}
            onClick={() => commit(strokes.slice(0, -1))}
          />
          <ToolButton
            icon={DeleteForver}
            title="Clear"
            disabled={strokes.length === 0}
            onClick={() => commit([])}
          />
        </Flex>
      </Flex>
      <Box
        sx={{
          border: "1px solid var(--border)",
          borderRadius: "default",
          overflow: "hidden",
          bg: "var(--background)"
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            display: "block",
            width: "100%",
            height: "auto",
            aspectRatio: `${width} / ${height}`,
            touchAction: "none",
            cursor: tool === "eraser" ? "cell" : "crosshair"
          }}
          onPointerDown={(e) => {
            if (tool === "eraser") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setCurrentStroke({
              tool,
              color,
              size: tool === "highlighter" ? size * 3 : size,
              points: [getPoint(e)]
            });
          }}
          onPointerMove={(e) => {
            if (!currentStroke) return;
            const point = getPoint(e);
            const lastPoint =
              currentStroke.points[currentStroke.points.length - 1];
            if (
              Math.abs(point.x - lastPoint.x) < 1 &&
              Math.abs(point.y - lastPoint.y) < 1
            ) {
              return;
            }
            setCurrentStroke({
              ...currentStroke,
              points: [...currentStroke.points, point]
            });
          }}
          onPointerUp={() => {
            if (!currentStroke) return;
            commit([...strokes, currentStroke]);
            setCurrentStroke(null);
          }}
        >
          {strokes.map((stroke, index) => renderStroke(stroke, index, true))}
          {currentStroke && renderStroke(currentStroke, -1, false)}
        </svg>
      </Box>
    </Flex>
  );
}

type ToolButtonProps = {
  title: string;
  icon: typeof Pen;
  toggled?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

function ToolButton(props: ToolButtonProps) {
  const { title, icon: ToolIcon, toggled, disabled, onClick } = props;
  return (
    <Button
      variant="secondary"
      bg={toggled ? "hover" : "transparent"}
      title={title}
      disabled={disabled}
      onClick={onClick}
      sx={{
        borderRadius: 0,
        cursor: disabled ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        flexShrink: 0
      }}
    >
      <ToolIcon size={18} />
    </Button>
  );
}
