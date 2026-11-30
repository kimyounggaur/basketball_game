import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Merge rigid parts without crossing animation joints or material boundaries. */
export function mergeRigidParts(parent: THREE.Object3D, disposeOriginals = false) {
  [...parent.children].forEach(child => { if (child instanceof THREE.Group) mergeRigidParts(child, disposeOriginals); });
  const batches = new Map<string, THREE.Mesh[]>();
  for (const child of parent.children) {
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || Array.isArray(child.material) || child.material.transparent) continue;
    const key = `${child.material.uuid}:${child.castShadow}:${child.receiveShadow}`;
    const batch = batches.get(key) || []; batch.push(child); batches.set(key, batch);
  }
  batches.forEach(batch => {
    if (batch.length < 2) return;
    const parts = batch.map(mesh => { mesh.updateMatrix(); return mesh.geometry.clone().applyMatrix4(mesh.matrix); });
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    if (!geometry) return;
    const merged = new THREE.Mesh(geometry, batch[0].material);
    merged.castShadow = batch[0].castShadow; merged.receiveShadow = batch[0].receiveShadow;
    batch.forEach(mesh => { parent.remove(mesh); if (disposeOriginals) mesh.geometry.dispose(); });
    parent.add(merged);
  });
}

/** A single vertex-colored draw for stationary, untextured arena structures. */
export function mergeArenaStructure(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const sources: THREE.Mesh[] = [];
  root.traverse(child => {
    if (child instanceof THREE.Mesh && !(child instanceof THREE.InstancedMesh) && child.material instanceof THREE.MeshLambertMaterial && !child.material.map && !child.material.transparent) sources.push(child);
  });
  if (sources.length < 2) return;
  const parts = sources.map(mesh => {
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); geometry.deleteAttribute('uv');
    const color = (mesh.material as THREE.MeshLambertMaterial).color;
    const data = new Float32Array(geometry.getAttribute('position').count * 3);
    for (let i = 0; i < data.length; i += 3) { data[i] = color.r; data[i + 1] = color.g; data[i + 2] = color.b; }
    geometry.setAttribute('color', new THREE.BufferAttribute(data, 3)); return geometry;
  });
  const geometry = mergeGeometries(parts); parts.forEach(part => part.dispose());
  if (!geometry) return;
  sources.forEach(mesh => { mesh.parent?.remove(mesh); mesh.geometry.dispose(); });
  root.add(new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true })));
}
