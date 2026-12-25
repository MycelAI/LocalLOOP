// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ScenePicture } from '../marketing/ScenePicture';
import { StageLabels } from './StageLabels';
import { percent } from './labels.js';
import { ASPECT, anchorsAt, cameraAt, chapterStill, project } from './timeline.js';

/** The end of one step as a still image, with its labels placed at build time. */
export function StepStill({ index }) {
  const time = chapterStill(index);
  const { matrix } = cameraAt(time);
  const at = Object.fromEntries(Object.entries(anchorsAt(time)).map(([id, point]) => {
    const [x, y] = project(matrix, point);
    return [id, { left: percent(x), top: percent(y) }];
  }));
  return (
    <div aria-hidden="true" className="step-still" style={{ aspectRatio: ASPECT }}>
      <ScenePicture name={`still-${index + 1}`} aspect={ASPECT} widths={[480, 800]} sizes="(min-width: 1400px) 760px, (min-width: 700px) 54vw, 100vw" />
      <StageLabels at={at} chapter={index} />
    </div>
  );
}
