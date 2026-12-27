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

import React, { createContext, useContext, useRef, useState } from "react";
import { Plugin } from "@react-pdf-viewer/core";
import {
  PDFAnnotations,
  PDFAnnotationElement,
  PDFAnnotationPoint,
  PDFAnnotationTool,
  PDFShapeElement,
  PDFStrokeElement,
  strokeToPathData
} from "./annotation-types";

export type AnnotationContextValue = {
  isActive: boolean;
  tool: PDFAnnotationTool;
  color: string;
  size: number;
  annotations: PDFAnnotations;
  commitElement: (pageIndex: number, element: PDFAnnotationElement) => void;
  eraseElement: (pageIndex: number, elementIndex: number) => void;
};

export const AnnotationContext = createContext<AnnotationContextValue | null>(
  null
);

export function annotationPlugin(): Plugin {
  return {
    renderPageLayer: (props) => (
      <PageAnnotationOverlay
        pageIndex={props.pageIndex}
        width={props.width}
        height={props.height}
      />
    )
  };
}

type PageAnnotationOverlayProps = {
  pageIndex: number;
  width: number;
  height: number;
};

const SHAPE_TOOLS: PDFAnnotationTool[] = [
  "rectangle",
  "ellipse",
  "line",
  "arrow"
];

function PageAnnotationOverlay(props: PageAnnotationOverlayProps) {
  const { pageIndex, width, height } = props;
  const context = useContext(AnnotationContext);
  const svgRef = useRef<SVGSVGElement>(null);
  const [currentStroke, setCurrentStroke] = useState<PDFStrokeElement | null>(
    null
  );
  const [draftShape, setDraftShape] = useState<PDFShapeElement | null>(null);
  const [pendingText, setPendingText] = useState<PDFAnnotationPoint | null>(
    null
  );
  const [textValue, setTextValue] = useState("");

  if (!context) return null;

  const {
    isActive,
    tool,
    color,
    size,
    annotations,
    commitElement,
    eraseElement
  } = context;
  const elements = annotations.pages[pageIndex] ?? [];
  const isShapeTool = SHAPE_TOOLS.includes(tool);
  const textSize = size * 3;

  const getPoint = (e: React.PointerEvent): PDFAnnotationPoint => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1),
      y: Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1)
    };
  };

  const commitPendingText = () => {
    if (pendingText && textValue.trim()) {
      commitElement(pageIndex, {
        kind: "text",
        text: textValue.trim(),
        color,
        size: textSize,
        x: pendingText.x,
        y: pendingText.y
      });
    }
    setPendingText(null);
    setTextValue("");
  };

  const renderElement = (
    element: PDFAnnotationElement,
    index: number,
    interactive: boolean
  ) => {
    const showEraser = interactive && isActive && tool === "eraser";
    const eraseHandler = (e: React.PointerEvent) => {
      e.stopPropagation();
      eraseElement(pageIndex, index);
    };

    if (element.kind === "stroke") {
      const pathData = strokeToPathData(element, width, height);
      const strokeWidth = element.size * width;
      return (
        <g key={index}>
          <path
            d={pathData}
            fill="none"
            stroke={element.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={element.tool === "highlighter" ? 0.4 : 1}
            pointerEvents="none"
          />
          {showEraser && (
            <path
              d={pathData}
              fill="none"
              stroke="transparent"
              strokeWidth={strokeWidth + 12}
              strokeLinecap="round"
              pointerEvents="stroke"
              style={{ cursor: "pointer" }}
              onPointerDown={eraseHandler}
            />
          )}
        </g>
      );
    }

    if (element.kind === "shape") {
      const shape = renderShape(element, width, height);
      return (
        <g key={index}>
          {shape}
          {showEraser && (
            <g
              pointerEvents="all"
              style={{ cursor: "pointer" }}
              onPointerDown={eraseHandler}
            >
              {renderShape(
                { ...element, color: "transparent" },
                width,
                height,
                element.size * width + 12
              )}
            </g>
          )}
        </g>
      );
    }

    const fontSize = element.size * width;
    const textWidth = element.text.length * fontSize * 0.6;
    return (
      <g key={index}>
        <text
          x={element.x * width}
          y={element.y * height}
          fontSize={fontSize}
          fill={element.color}
          fontFamily="sans-serif"
          pointerEvents="none"
        >
          {element.text}
        </text>
        {showEraser && (
          <rect
            x={element.x * width - 4}
            y={element.y * height - fontSize}
            width={textWidth + 8}
            height={fontSize * 1.3}
            fill="transparent"
            style={{ cursor: "pointer" }}
            onPointerDown={eraseHandler}
          />
        )}
      </g>
    );
  };

  const cursor = !isActive
    ? "default"
    : tool === "eraser"
    ? "cell"
    : tool === "text"
    ? "text"
    : "crosshair";

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: 2,
        pointerEvents: isActive ? "auto" : "none",
        touchAction: isActive ? "none" : "auto"
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ display: "block", cursor }}
        onPointerDown={(e) => {
          if (!isActive || tool === "eraser") return;
          const point = getPoint(e);
          if (tool === "text") {
            setPendingText(point);
            setTextValue("");
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          if (tool === "pen" || tool === "highlighter") {
            setCurrentStroke({
              kind: "stroke",
              tool,
              color,
              size: tool === "highlighter" ? size * 3 : size,
              points: [point]
            });
          } else if (isShapeTool) {
            setDraftShape({
              kind: "shape",
              shape: tool as PDFShapeElement["shape"],
              color,
              size,
              from: point,
              to: point
            });
          }
        }}
        onPointerMove={(e) => {
          const point = getPoint(e);
          if (currentStroke) {
            const lastPoint =
              currentStroke.points[currentStroke.points.length - 1];
            if (
              Math.abs(point.x - lastPoint.x) < 0.001 &&
              Math.abs(point.y - lastPoint.y) < 0.001
            ) {
              return;
            }
            setCurrentStroke({
              ...currentStroke,
              points: [...currentStroke.points, point]
            });
          } else if (draftShape) {
            setDraftShape({ ...draftShape, to: point });
          }
        }}
        onPointerUp={() => {
          if (currentStroke) {
            commitElement(pageIndex, currentStroke);
            setCurrentStroke(null);
          } else if (draftShape) {
            const dx = Math.abs(draftShape.to.x - draftShape.from.x);
            const dy = Math.abs(draftShape.to.y - draftShape.from.y);
            if (dx > 0.002 || dy > 0.002) {
              commitElement(pageIndex, draftShape);
            }
            setDraftShape(null);
          }
        }}
      >
        {elements.map((element, index) => renderElement(element, index, true))}
        {currentStroke && renderElement(currentStroke, -1, false)}
        {draftShape && renderElement(draftShape, -1, false)}
      </svg>
      {pendingText && (
        <input
          autoFocus
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          onBlur={commitPendingText}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitPendingText();
            if (e.key === "Escape") {
              setPendingText(null);
              setTextValue("");
            }
          }}
          placeholder="Text…"
          style={{
            position: "absolute",
            left: `${pendingText.x * 100}%`,
            top: `${pendingText.y * 100}%`,
            transform: "translateY(-100%)",
            fontSize: Math.max(textSize * width, 12),
            color,
            background: "rgba(255,255,255,0.85)",
            border: "1px solid #1971c2",
            borderRadius: 4,
            padding: "2px 6px",
            outline: "none",
            minWidth: 120,
            zIndex: 3
          }}
        />
      )}
    </div>
  );
}

function renderShape(
  element: PDFShapeElement,
  width: number,
  height: number,
  strokeWidthOverride?: number
) {
  const x1 = element.from.x * width;
  const y1 = element.from.y * height;
  const x2 = element.to.x * width;
  const y2 = element.to.y * height;
  const strokeWidth = strokeWidthOverride ?? element.size * width;
  const common = {
    stroke: element.color,
    strokeWidth,
    fill: "none",
    pointerEvents: "none" as const
  };

  switch (element.shape) {
    case "rectangle":
      return (
        <rect
          x={Math.min(x1, x2)}
          y={Math.min(y1, y2)}
          width={Math.abs(x2 - x1)}
          height={Math.abs(y2 - y1)}
          {...common}
        />
      );
    case "ellipse":
      return (
        <ellipse
          cx={(x1 + x2) / 2}
          cy={(y1 + y2) / 2}
          rx={Math.abs(x2 - x1) / 2}
          ry={Math.abs(y2 - y1) / 2}
          {...common}
        />
      );
    case "line":
      return (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          {...common}
          strokeLinecap="round"
        />
      );
    case "arrow": {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLength = Math.max(strokeWidth * 4, 10);
      const wingAngle = Math.PI / 7;
      const p1x = x2 - headLength * Math.cos(angle - wingAngle);
      const p1y = y2 - headLength * Math.sin(angle - wingAngle);
      const p2x = x2 - headLength * Math.cos(angle + wingAngle);
      const p2y = y2 - headLength * Math.sin(angle + wingAngle);
      return (
        <g pointerEvents="none">
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={element.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <polygon
            points={`${x2},${y2} ${p1x},${p1y} ${p2x},${p2y}`}
            fill={element.color}
          />
        </g>
      );
    }
  }
}
