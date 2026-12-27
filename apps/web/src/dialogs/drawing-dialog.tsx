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

import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { BaseDialogProps, DialogManager } from "../common/dialog-manager";
import Dialog from "../components/dialog";
import { Loading } from "../components/icons";
import { strings } from "@notesnook/intl";
import {
  parseScene,
  serializeScene,
  type DrawingAttributes,
  type ExcalidrawScene
} from "../extensions/drawing/types";

const ExcalidrawEditor = lazy(() =>
  import("../components/drawing/excalidraw-editor").then((module) => ({
    default: module.ExcalidrawEditor
  }))
);

export type DrawingDialogProps = BaseDialogProps<boolean> & {
  title: string;
  initialScene?: string;
  onSave: (drawing: DrawingAttributes) => void;
};

export const DrawingDialog = DialogManager.register(function DrawingDialog(
  props: DrawingDialogProps
) {
  const initialScene = useMemo(
    () => parseScene(props.initialScene),
    [props.initialScene]
  );
  const [scene, setScene] = useState<ExcalidrawScene>(
    initialScene ?? { elements: [] }
  );
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { exportSceneSnapshot } = await import(
        "../components/drawing/excalidraw-editor"
      );
      const svg = await exportSceneSnapshot(sceneRef.current);
      props.onSave({
        scene: serializeScene(sceneRef.current),
        svg
      });
      props.onClose(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={true}
      title={props.title}
      width="90%"
      height="85%"
      onClose={() => props.onClose(false)}
      positiveButton={{
        text: saving ? strings.saving() : strings.save(),
        onClick: handleSave
      }}
      negativeButton={{
        text: strings.cancel(),
        onClick: () => props.onClose(false)
      }}
    >
      <div style={{ height: "60vh", minHeight: 400 }}>
        <Suspense fallback={<Loading />}>
          <ExcalidrawEditor initialScene={initialScene} onChange={setScene} />
        </Suspense>
      </div>
    </Dialog>
  );
});
