import { MeshData, sortNearFirst } from './mesh-writer';
import { SetId, buildSet } from './sets';

/** Builds a place off the main thread and hands its buffers over without copying. */
const port = self as unknown as {
  onmessage: ((e: MessageEvent<SetId>) => void) | null;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};

const buffers = (mesh: MeshData): Transferable[] => [mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer] as ArrayBuffer[];

port.onmessage = ({ data: id }) => {
  const built = buildSet(id);
  const { target, tilt, turn } = built.view;
  const reach = 14;
  const solid = sortNearFirst(
    built.solid,
    target[0] + Math.sin(turn) * Math.cos(tilt) * reach,
    target[1] + Math.sin(tilt) * reach,
    target[2] + Math.cos(turn) * Math.cos(tilt) * reach
  );
  port.postMessage({ ...built, solid }, [solid, built.glow, built.water, ...built.actors.map((a) => a.mesh)].flatMap(buffers));
};
