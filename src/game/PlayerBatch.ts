import * as THREE from 'three';

interface PartBatch { mesh: THREE.InstancedMesh; sources: THREE.Mesh[]; }

/** The animation hierarchy stays intact; only its draw submission is instanced. */
export class PlayerBatch {
  group = new THREE.Group();
  private batches: PartBatch[] = [];
  private roots: THREE.Group[];
  private atlas: THREE.CanvasTexture | null = null;

  constructor(roots: THREE.Group[]) {
    this.roots = roots;
    const byGeometry = new Map<string, THREE.Mesh[]>(), jerseys: THREE.Mesh[] = [];
    roots.forEach(root => root.traverse(child => {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) return;
      const material = child.material as THREE.MeshLambertMaterial;
      if (material.map) jerseys.push(child);
      else {
        const geometry = child.geometry as THREE.BufferGeometry & { parameters?: unknown };
        const key = `${geometry.type}:${JSON.stringify(geometry.parameters)}:${material.transparent}`;
        const sources = byGeometry.get(key) || []; sources.push(child); byGeometry.set(key, sources);
      }
      child.visible = false;
    }));
    byGeometry.forEach(sources => {
      const original = sources[0].material as THREE.MeshLambertMaterial;
      const material = original.transparent
        ? new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: original.opacity, depthWrite: false })
        : new THREE.MeshLambertMaterial({ color: '#ffffff' });
      const mesh = new THREE.InstancedMesh(sources[0].geometry.clone(), material, sources.length);
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      sources.forEach((source, i) => mesh.setColorAt(i, (source.material as THREE.MeshLambertMaterial).color));
      this.batches.push({ mesh, sources }); this.group.add(mesh);
    });
    if (jerseys.length) {
      const canvas = document.createElement('canvas'); canvas.width = jerseys.length * 128; canvas.height = 128;
      const context = canvas.getContext('2d')!;
      jerseys.forEach((source, index) => { const material = source.material as THREE.MeshLambertMaterial; context.drawImage(material.map!.image as HTMLCanvasElement, index * 128, 0, 128, 128); });
      this.atlas = new THREE.CanvasTexture(canvas); this.atlas.colorSpace = THREE.SRGBColorSpace;
      const geometry = jerseys[0].geometry.clone();
      geometry.setAttribute('jerseyIndex', new THREE.InstancedBufferAttribute(Float32Array.from(jerseys.map((_, i) => i)), 1));
      const material = new THREE.MeshLambertMaterial({ map: this.atlas, transparent: true, depthWrite: false });
      material.onBeforeCompile = shader => {
        shader.vertexShader = 'attribute float jerseyIndex;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x = (vMapUv.x + jerseyIndex) / ${jerseys.length.toFixed(1)};\n#endif`);
      };
      material.customProgramCacheKey = () => `jersey-atlas-${jerseys.length}`;
      const mesh = new THREE.InstancedMesh(geometry, material, jerseys.length); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.batches.push({ mesh, sources: jerseys }); this.group.add(mesh);
    }
    this.update();
  }

  update() {
    this.roots.forEach(root => root.updateMatrixWorld(true));
    this.batches.forEach(batch => {
      batch.sources.forEach((source, index) => batch.mesh.setMatrixAt(index, source.matrixWorld));
      batch.mesh.instanceMatrix.needsUpdate = true;
    });
  }

  dispose() {
    this.batches.forEach(batch => { batch.mesh.geometry.dispose(); (batch.mesh.material as THREE.Material).dispose(); });
    this.atlas?.dispose();
  }
}
