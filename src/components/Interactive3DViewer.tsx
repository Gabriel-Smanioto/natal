import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, Pause, Play } from 'lucide-react';
import { ShapeModelId } from '../types/catalog';
import { buildShapeGroup, createFilamentMaterial } from '../utils/threeModels';

interface Interactive3DViewerProps {
  shapeId: ShapeModelId;
  colorHex: string;
  isSilk: boolean;
  colorName: string;
  productName: string;
}

export const Interactive3DViewer: React.FC<Interactive3DViewerProps> = ({
  shapeId,
  colorHex,
  isSilk,
  colorName,
  productName,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const rotationRef = useRef({ theta: 0.65, phi: 1.12, zoom: 1 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const autoRotateRef = useRef(true);

  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 400;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAEAEA');

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);

    const hemi = new THREE.HemisphereLight('#ffffff', '#d4d0c8', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffaf2', 1.7);
    keyLight.position.set(3.5, 5.5, 4.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#e8eef5', 0.65);
    fillLight.position.set(-4.0, 2.5, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 0.55);
    rimLight.position.set(0, 3.5, -4.5);
    scene.add(rimLight);

    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y =
      shapeId === 'ribbed-tray' ? -0.17 : shapeId === 'pleated-tree' ? -1.25 : -1.05;
    floor.receiveShadow = true;
    scene.add(floor);

    const modelGroup = buildShapeGroup(shapeId, colorHex, isSilk);
    modelGroupRef.current = modelGroup;
    scene.add(modelGroup);

    const baseRadius = shapeId === 'ribbed-tray' ? 4.4 : 4.2;
    rotationRef.current = {
      theta: shapeId === 'ribbed-tray' ? 0.64 : 0.45,
      phi: shapeId === 'ribbed-tray' ? 1.16 : 1.18,
      zoom: 1,
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (autoRotateRef.current && !isDraggingRef.current) {
        rotationRef.current.theta += 0.0045;
      }
      const { theta, phi, zoom } = rotationRef.current;
      const r = baseRadius / zoom;
      camera.position.x = r * Math.sin(phi) * Math.sin(theta);
      camera.position.y = r * Math.cos(phi);
      camera.position.z = r * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      modelGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [shapeId]);

  // Update filament material smoothly when color or finish changes
  useEffect(() => {
    const group = modelGroupRef.current;
    if (!group) return;
    const newMat = createFilamentMaterial(colorHex, isSilk);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (
          obj.material instanceof THREE.MeshStandardMaterial &&
          obj.material.color.getHexString() !== '2b2824'
        ) {
          obj.material.dispose();
          obj.material = newMat;
        }
      }
    });
  }, [colorHex, isSilk]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    rotationRef.current.theta -= dx * 0.01;
    rotationRef.current.phi = Math.max(
      0.35,
      Math.min(1.48, rotationRef.current.phi - dy * 0.008)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    rotationRef.current.zoom = Math.max(0.75, Math.min(1.65, rotationRef.current.zoom + delta));
  };

  const resetView = () => {
    rotationRef.current = {
      theta: shapeId === 'ribbed-tray' ? 0.64 : 0.45,
      phi: shapeId === 'ribbed-tray' ? 1.16 : 1.18,
      zoom: 1,
    };
  };

  if (webglError) {
    return (
      <div className="w-full h-full min-h-[320px] bg-[#EAEAEA] flex flex-col items-center justify-center p-6 text-center">
        <div
          className="w-14 h-14 rounded-full border border-black/10 mb-3"
          style={{ backgroundColor: colorHex }}
        />
        <p className="text-sm font-medium text-[#18181B]">{productName}</p>
        <p className="text-xs text-[#52525B] mt-1">Cor selecionada: {colorName}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[320px] bg-[#EAEAEA] select-none overflow-hidden">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="w-full h-full touch-none"
        aria-label={`Visualizador 3D interativo de ${productName} na cor ${colorName}`}
      />

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
        <span className="text-[11px] font-medium text-[#52525B] bg-[#FAF9F6]/85 backdrop-blur-sm px-2.5 py-1 rounded border border-black/8">
          Arraste para girar · Role para aproximar
        </span>
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium bg-[#FAF9F6]/90 hover:bg-white text-[#18181B] rounded border border-black/10 transition-colors whitespace-nowrap shrink-0"
            aria-label={autoRotate ? 'Pausar rotação' : 'Girar automaticamente'}
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoRotate ? 'Pausar' : 'Girar'}</span>
          </button>
          <button
            type="button"
            onClick={resetView}
            className="h-8 w-8 inline-flex items-center justify-center bg-[#FAF9F6]/90 hover:bg-white text-[#18181B] rounded border border-black/10 transition-colors shrink-0"
            aria-label="Resetar ângulo da câmera"
            title="Resetar ângulo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
