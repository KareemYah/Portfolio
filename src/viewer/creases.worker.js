// Build only the visible architectural creases, off the input/render thread.
import { BufferGeometry, BufferAttribute, EdgesGeometry } from 'three';
self.onmessage = ({data:{positions,indices}}) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(positions,3));
  geometry.setIndex(new BufferAttribute(indices,1));
  const edges = new EdgesGeometry(geometry,32);
  const lines = edges.attributes.position.array;
  self.postMessage(lines,[lines.buffer]);
};
