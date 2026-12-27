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

import { Worker, Viewer, PasswordStatus } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";
import { ToolbarSlot, toolbarPlugin } from "@react-pdf-viewer/toolbar";
import { Button, Flex, Text } from "@theme-ui/components";
import { searchPlugin } from "@react-pdf-viewer/search";
import "@react-pdf-viewer/search/lib/styles/index.css";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Fullscreen,
  Icon,
  ZoomIn,
  ZoomOut,
  Close,
  Search,
  Pen,
  Highlighter,
  Eraser,
  Undo,
  DeleteForver
} from "../icons";
import { useStore as useThemeStore } from "../../stores/theme-store";
import Field from "../field";
import { LinkPlugin } from "./links-plugin";
import Config from "../../utils/config";
import { ErrorText } from "../error-text";
import { strings } from "@notesnook/intl";
import {
  AnnotationContext,
  AnnotationContextValue,
  annotationPlugin
} from "./annotation-plugin";
import {
  PDFAnnotations,
  PDFAnnotationTool,
  parsePDFAnnotations,
  serializePDFAnnotations
} from "./annotation-types";

export type PdfPreviewProps = {
  fileUrl: string | Uint8Array;
  onClose?: () => void;
  hash?: string;
  initialAnnotations?: string;
  onAnnotationsChange?: (annotations: string) => void;
};

const ANNOTATION_COLORS = [
  "#e03131",
  "#1971c2",
  "#2f9e44",
  "#f08c00",
  "#000000"
];
const ANNOTATION_SIZES = [
  { title: "S", value: 0.004 },
  { title: "M", value: 0.008 },
  { title: "L", value: 0.015 }
];

export function PdfPreview(props: PdfPreviewProps) {
  const { fileUrl, onClose, hash, initialAnnotations, onAnnotationsChange } =
    props;

  const toolbarInstance = toolbarPlugin();
  const { Toolbar } = toolbarInstance;
  const searchPluginInstance = searchPlugin();
  const { ShowSearchPopover } = searchPluginInstance;
  const annotationPluginInstance = useMemo(() => annotationPlugin(), []);

  const theme = useThemeStore((state) => state.colorScheme);

  const annotationsEnabled = !!onAnnotationsChange;
  const [isAnnotating, setIsAnnotating] = useState(false);
  const [tool, setTool] = useState<PDFAnnotationTool>("pen");
  const [color, setColor] = useState(ANNOTATION_COLORS[0]);
  const [size, setSize] = useState(ANNOTATION_SIZES[1].value);
  const [currentPage, setCurrentPage] = useState(0);
  const [annotations, setAnnotations] = useState<PDFAnnotations>(() =>
    parsePDFAnnotations(initialAnnotations)
  );
  const [history, setHistory] = useState<PDFAnnotations[]>([]);
  const isFirstAnnotationsRender = useRef(true);
  const onAnnotationsChangeRef = useRef(onAnnotationsChange);

  useEffect(() => {
    onAnnotationsChangeRef.current = onAnnotationsChange;
  }, [onAnnotationsChange]);

  useEffect(() => {
    const parsed = parsePDFAnnotations(initialAnnotations);
    setAnnotations((current) =>
      serializePDFAnnotations(current) === serializePDFAnnotations(parsed)
        ? current
        : parsed
    );
    setHistory([]);
  }, [hash, initialAnnotations]);

  useEffect(() => {
    if (isFirstAnnotationsRender.current) {
      isFirstAnnotationsRender.current = false;
      return;
    }
    if (!onAnnotationsChangeRef.current) return;
    const timer = setTimeout(() => {
      onAnnotationsChangeRef.current?.(serializePDFAnnotations(annotations));
    }, 800);
    return () => clearTimeout(timer);
  }, [annotations]);

  const annotationContext = useMemo<AnnotationContextValue>(
    () => ({
      isActive: isAnnotating,
      tool,
      color,
      size,
      annotations,
      commitStroke: (pageIndex, stroke) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: [...(prev.pages[pageIndex] ?? []), stroke]
          }
        }));
      },
      eraseStroke: (pageIndex, strokeIndex) => {
        setHistory((prev) => [...prev, annotations]);
        setAnnotations((prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageIndex]: (prev.pages[pageIndex] ?? []).filter(
              (_, index) => index !== strokeIndex
            )
          }
        }));
      }
    }),
    [isAnnotating, tool, color, size, annotations]
  );

  const undoAnnotation = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory((prev) => prev.slice(0, -1));
    setAnnotations(previous);
  };

  const clearCurrentPage = () => {
    if (!annotations.pages[currentPage]?.length) return;
    setHistory((prev) => [...prev, annotations]);
    setAnnotations((prev) => ({
      ...prev,
      pages: { ...prev.pages, [currentPage]: [] }
    }));
  };

  return (
    <Worker workerUrl="/pdf.worker.min.js">
      <Flex sx={{ p: 1, pt: 0, justifyContent: "space-between" }}>
        <Toolbar>
          {(props: ToolbarSlot) => {
            const {
              CurrentPageInput,
              CurrentScale,
              GoToNextPage,
              GoToPreviousPage,
              NumberOfPages,
              EnterFullScreen
            } = props;

            return (
              <>
                <Flex
                  sx={{
                    bg: "var(--background-secondary)",
                    borderRadius: "default",
                    overflow: "hidden",
                    alignItems: "center",

                    ".rpv-search__popover label, .rpv-search__popover span": {
                      fontFamily: "body",
                      fontSize: "body",
                      color: "paragraph"
                    },

                    ".rpv-core__popover-body, .rpv-core__arrow": {
                      bg: "background",
                      borderColor: "border",
                      color: "paragraph"
                    },

                    ".rpv-search__popover .rpv-core__minimal-button": {
                      color: "icon",
                      ":hover": {
                        bg: "hover"
                      }
                    },

                    ".rpv-search__popover .rpv-core__button": {
                      bg: "background-secondary",
                      color: "paragraph",
                      border: "none",
                      ":hover": {
                        bg: "hover"
                      }
                    },

                    ".rpv-search__popover-label-checkbox": {
                      accentColor: "var(--accent)"
                    },

                    ".rpv-core__textbox": {
                      width: "45px",
                      mr: 1,
                      borderRadius: "default",
                      px: 1,
                      py: "2px",
                      height: "auto",
                      bg: "background",
                      border: "none",
                      outline: "1.5px solid var(--border)",
                      fontFamily: "body",
                      fontWeight: "body",
                      fontSize: "input",
                      color: "paragraph",
                      ":focus": {
                        outline: "2px solid var(--accent)"
                      },
                      ":hover:not(:focus)": {
                        outline: "1.5px solid var(--accent)"
                      }
                    },

                    ".rpv-search__popover .rpv-core__textbox": {
                      width: "85% !important"
                    }
                  }}
                >
                  <ShowSearchPopover>
                    {(props) => (
                      <ToolbarButton
                        icon={Search}
                        title={strings.search()}
                        onClick={props.onClick}
                      />
                    )}
                  </ShowSearchPopover>
                  <GoToPreviousPage>
                    {(props) => (
                      <ToolbarButton
                        icon={ChevronUp}
                        disabled={props.isDisabled}
                        title={strings.goToPreviousPage()}
                        onClick={props.onClick}
                      />
                    )}
                  </GoToPreviousPage>
                  <CurrentPageInput />
                  <NumberOfPages>
                    {(props) => (
                      <Text variant="body" sx={{ mr: 1 }}>
                        / {props.numberOfPages}
                      </Text>
                    )}
                  </NumberOfPages>
                  <GoToNextPage>
                    {(props) => (
                      <ToolbarButton
                        icon={ChevronDown}
                        disabled={props.isDisabled}
                        title={strings.goToNextPage()}
                        onClick={props.onClick}
                      />
                    )}
                  </GoToNextPage>
                </Flex>

                <Flex
                  sx={{
                    bg: "var(--background-secondary)",
                    borderRadius: "default",
                    overflow: "hidden",
                    alignItems: "center"
                  }}
                >
                  <props.ZoomOut>
                    {(props) => (
                      <ToolbarButton
                        icon={ZoomOut}
                        title={strings.zoomOut()}
                        onClick={props.onClick}
                      />
                    )}
                  </props.ZoomOut>
                  <CurrentScale>
                    {(props) => (
                      <Text variant="body" sx={{ mx: 1 }}>{`${Math.round(
                        props.scale * 100
                      )}%`}</Text>
                    )}
                  </CurrentScale>
                  <props.ZoomIn>
                    {(props) => (
                      <ToolbarButton
                        icon={ZoomIn}
                        title={strings.zoomIn()}
                        onClick={props.onClick}
                      />
                    )}
                  </props.ZoomIn>
                </Flex>

                <Flex
                  sx={{
                    bg: "var(--background-secondary)",
                    borderRadius: "default",
                    overflow: "hidden",
                    alignItems: "center"
                  }}
                >
                  <props.Download>
                    {(props) => (
                      <ToolbarButton
                        icon={Download}
                        title={strings.network.download()}
                        onClick={props.onClick}
                      />
                    )}
                  </props.Download>
                  <EnterFullScreen>
                    {(props) => (
                      <ToolbarButton
                        icon={Fullscreen}
                        title={strings.enterFullScreen()}
                        onClick={props.onClick}
                      />
                    )}
                  </EnterFullScreen>

                  {annotationsEnabled && (
                    <ToolbarButton
                      icon={Pen}
                      title="Annotate"
                      toggled={isAnnotating}
                      onClick={() => setIsAnnotating((prev) => !prev)}
                    />
                  )}

                  {onClose && (
                    <ToolbarButton
                      icon={Close}
                      title={strings.close()}
                      onClick={onClose}
                    />
                  )}
                </Flex>
              </>
            );
          }}
        </Toolbar>
      </Flex>
      {annotationsEnabled && isAnnotating && (
        <Flex
          sx={{
            p: 1,
            pt: 0,
            gap: 1,
            alignItems: "center",
            flexWrap: "wrap"
          }}
        >
          <Flex
            sx={{
              bg: "var(--background-secondary)",
              borderRadius: "default",
              overflow: "hidden",
              alignItems: "center"
            }}
          >
            <ToolbarButton
              icon={Pen}
              title="Pen"
              toggled={tool === "pen"}
              onClick={() => setTool("pen")}
            />
            <ToolbarButton
              icon={Highlighter}
              title="Highlighter"
              toggled={tool === "highlighter"}
              onClick={() => setTool("highlighter")}
            />
            <ToolbarButton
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
            {ANNOTATION_COLORS.map((annotationColor) => (
              <Button
                key={annotationColor}
                title={annotationColor}
                onClick={() => setColor(annotationColor)}
                sx={{
                  bg: annotationColor,
                  width: 20,
                  height: 20,
                  minWidth: 20,
                  p: 0,
                  borderRadius: "50%",
                  cursor: "pointer",
                  outline:
                    color === annotationColor
                      ? "2px solid var(--accent)"
                      : "none",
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
            {ANNOTATION_SIZES.map((annotationSize) => (
              <Button
                key={annotationSize.title}
                variant="secondary"
                bg="transparent"
                title={`Size ${annotationSize.title}`}
                onClick={() => setSize(annotationSize.value)}
                sx={{
                  borderRadius: 0,
                  px: 2,
                  cursor: "pointer",
                  bg: size === annotationSize.value ? "hover" : "transparent"
                }}
              >
                <Text variant="body">{annotationSize.title}</Text>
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
            <ToolbarButton
              icon={Undo}
              title="Undo"
              disabled={history.length === 0}
              onClick={undoAnnotation}
            />
            <ToolbarButton
              icon={DeleteForver}
              title="Clear page"
              onClick={clearCurrentPage}
            />
          </Flex>
          <Text variant="body" sx={{ color: "paragraph" }}>
            Draw on the page. Annotations are saved to the note automatically.
          </Text>
        </Flex>
      )}
      <AnnotationContext.Provider value={annotationContext}>
        <Viewer
          fileUrl={fileUrl}
          theme={theme}
          initialPage={hash ? getPDFConfig(hash).page : 1}
          defaultScale={hash ? getPDFConfig(hash).scale : 1}
          onPageChange={(e) => {
            setCurrentPage(e.currentPage - 1);
            if (hash) setPDFConfig(hash, { page: e.currentPage });
          }}
          onZoom={(e) => {
            if (hash) setPDFConfig(hash, { scale: e.scale });
          }}
          transformGetDocumentParams={(options) => {
            (options as any).isEvalSupported = false;
            return options;
          }}
          // onDocumentAskPassword={(e) => {
          //   e.verifyPassword("failed");
          // }}
          renderProtectedView={(props) => (
            <Flex
              mx={2}
              sx={{
                flex: "1",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "100%"
              }}
            >
              <Flex
                sx={{
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Text
                  data-test-id="unlock-note-title"
                  variant="heading"
                  sx={{ fontSize: 28, textAlign: "center" }}
                >
                  {strings.pdfLocked()}
                </Text>
              </Flex>
              <Text
                variant="subheading"
                mt={1}
                mb={4}
                sx={{ textAlign: "center", color: "paragraph" }}
              >
                {strings.pdfLockedDesc()}.
              </Text>
              <Field
                id="document-password"
                autoFocus
                sx={{ width: "95%", maxWidth: 400 }}
                placeholder={strings.enterPassword()}
                type="password"
                onKeyUp={async (e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === "Enter") {
                    props.verifyPassword(e.currentTarget.value);
                  }
                }}
              />
              {props.passwordStatus === PasswordStatus.WrongPassword && (
                <ErrorText error={strings.passwordIncorrect()} />
              )}
              <Button
                mt={3}
                variant="accent"
                data-test-id="unlock-note-submit"
                sx={{ borderRadius: 100, px: 30 }}
                onClick={async () => {}}
              >
                {strings.unlock()}
              </Button>
            </Flex>
          )}
          plugins={[
            toolbarInstance,
            searchPluginInstance,
            LinkPlugin(),
            annotationPluginInstance
          ]}
        ></Viewer>
      </AnnotationContext.Provider>
    </Worker>
  );
}
export default PdfPreview;

type ToolbarButtonProps = {
  title: string;
  disabled?: boolean;
  hideOnMobile?: boolean;
  hidden?: boolean;
  toggled?: boolean;
  onClick: () => void;
  icon: Icon;
  iconSize?: number;
};
function ToolbarButton(props: ToolbarButtonProps) {
  const { title, disabled, hideOnMobile, hidden, toggled, onClick, iconSize } =
    props;

  return (
    <Button
      data-test-id={title}
      disabled={disabled}
      variant="secondary"
      bg={toggled ? "hover" : "transparent"}
      title={title}
      sx={{
        borderRadius: 0,
        display: [hideOnMobile ? "none" : "flex", hidden ? "none" : "flex"],
        cursor: !disabled ? "pointer" : "not-allowed",
        flexDirection: "row",
        flexShrink: 0,
        alignItems: "center"
      }}
      onClick={onClick}
    >
      <props.icon size={iconSize || 18} />
    </Button>
  );
}

type PDFConfig = {
  scale: number;
  page: number;
};

function getPDFConfig(hash: string): PDFConfig {
  return Config.get(`pdf:config:${hash}`, { scale: 1, page: 0 });
}
function setPDFConfig(hash: string, config: Partial<PDFConfig>) {
  Config.set(`pdf:config:${hash}`, { ...getPDFConfig(hash), ...config });
}
