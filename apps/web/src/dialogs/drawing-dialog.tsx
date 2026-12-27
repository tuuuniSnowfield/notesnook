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

import { useState } from "react";
import type { DrawingAttributes } from "@notesnook/editor";
import { BaseDialogProps, DialogManager } from "../common/dialog-manager";
import Dialog from "../components/dialog";
import { DrawingCanvas } from "../components/drawing/drawing-canvas";
import { strings } from "@notesnook/intl";

export type DrawingDialogProps = BaseDialogProps<boolean> & {
  title: string;
  initialData?: Partial<DrawingAttributes>;
  onSave: (drawing: DrawingAttributes) => void;
};

export const DEFAULT_DRAWING_WIDTH = 800;
export const DEFAULT_DRAWING_HEIGHT = 500;

export const DrawingDialog = DialogManager.register(function DrawingDialog(
  props: DrawingDialogProps
) {
  const width = props.initialData?.width || DEFAULT_DRAWING_WIDTH;
  const height = props.initialData?.height || DEFAULT_DRAWING_HEIGHT;
  const [strokes, setStrokes] = useState(props.initialData?.strokes || "[]");

  return (
    <Dialog
      isOpen={true}
      title={props.title}
      width="700px"
      height="80%"
      onClose={() => props.onClose(false)}
      positiveButton={{
        text: strings.save(),
        onClick: () => {
          props.onSave({ strokes, width, height });
          props.onClose(true);
        }
      }}
      negativeButton={{
        text: strings.cancel(),
        onClick: () => props.onClose(false)
      }}
    >
      <DrawingCanvas
        strokes={strokes}
        onChange={setStrokes}
        width={width}
        height={height}
      />
    </Dialog>
  );
});
