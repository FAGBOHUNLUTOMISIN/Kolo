import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

function roundedShape(width, height, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const s = new THREE.Shape();
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function makeFrontTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(239,194,126,.82)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(28, 28, 456, 456, 34);
  ctx.stroke();

  // Small stamped geometric marks inspired by Nigerian textile and pottery motifs.
  for (let i = 0; i < 9; i++) {
    const x = 68 + i * 47;
    ctx.save();
    ctx.translate(x, 76);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.save();
    ctx.translate(x, 436);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }

  // A layered diamond medallion gives the front a recognisable textile-inspired signature.
  [112, 96, 80].forEach((radius, index) => {
    ctx.save();
    ctx.translate(256, 235);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = index === 0 ? 'rgba(246,205,139,.22)' : 'rgba(246,205,139,.55)';
    ctx.lineWidth = index === 0 ? 2 : 3;
    ctx.strokeRect(-radius / 2, -radius / 2, radius, radius);
    ctx.restore();
  });
  ctx.beginPath();
  ctx.arc(256, 235, 68, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246,205,139,.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 235, 76, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246,205,139,.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f4d39a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 94px Georgia, serif';
  ctx.fillText('K', 256, 232);
  ctx.font = 'bold 25px Arial, sans-serif';
  ctx.letterSpacing = '12px';
  ctx.fillText('K O L O', 256, 345);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeBanknoteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 768, 420);
  gradient.addColorStop(0, '#d7b879');
  gradient.addColorStop(.48, '#b98b4e');
  gradient.addColorStop(1, '#ead6a5');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 420);
  ctx.strokeStyle = 'rgba(42,75,48,.68)';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 724, 376);
  ctx.strokeStyle = 'rgba(42,75,48,.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 684, 336);
  ctx.fillStyle = 'rgba(24,70,47,.12)';
  ctx.beginPath();
  ctx.ellipse(384, 210, 135, 145, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,76,51,.38)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(384, 210, 118, 128, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#194b35';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 112px Georgia, serif';
  ctx.fillText('K', 384, 195);
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('KOLO • SAVINGS TOKEN', 384, 315);
  ctx.textAlign = 'left';
  ctx.font = 'bold 25px Arial, sans-serif';
  ctx.fillText('A LITTLE BY LITTLE', 65, 88);
  ctx.textAlign = 'right';
  ctx.fillText('DEMO NOTE', 703, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export default function KoloBox({ state = 'idle', compact = false }) {
  const mountRef = useRef(null);
  const sceneApi = useRef(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      host.dataset.webgl = 'unavailable';
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Animated three-dimensional jade Kolo savings box');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(3.05, 2.25, 5.05);
    camera.lookAt(0, 0.02, 0);

    scene.add(new THREE.HemisphereLight(0xd7ead8, 0x17231d, 2.05));
    const key = new THREE.DirectionalLight(0xe3f1d9, 3.1);
    key.position.set(-3.5, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    scene.add(key);
    const rim = new THREE.PointLight(0x9edb78, 28, 8);
    rim.position.set(3, 1.8, -2.5);
    scene.add(rim);
    const fill = new THREE.PointLight(0xc8d8a0, 13, 7);
    fill.position.set(-3, -1, 3);
    scene.add(fill);

    const group = new THREE.Group();
    scene.add(group);

    const clay = new THREE.MeshStandardMaterial({
      color: 0x24513f,
      roughness: 0.58,
      metalness: 0.02,
      bumpScale: 0.035
    });
    // A rounded lathed vessel replaces the old rectangular box silhouette.
    // The profile is intentionally hand-shaped: a full belly, soft shoulder and narrow neck.
    const vesselProfile = [
      new THREE.Vector2(0.42, -0.86),
      new THREE.Vector2(0.68, -0.82),
      new THREE.Vector2(0.91, -0.65),
      new THREE.Vector2(1.04, -0.38),
      new THREE.Vector2(1.09, -0.05),
      new THREE.Vector2(1.04, 0.28),
      new THREE.Vector2(0.91, 0.53),
      new THREE.Vector2(0.72, 0.70),
      new THREE.Vector2(0.66, 0.82),
      new THREE.Vector2(0.62, 0.86)
    ];
    const bodyGeometry = new THREE.LatheGeometry(vesselProfile, 96);
    bodyGeometry.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeometry, clay);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Fine brass rings and a grounded ceramic foot give the vessel a crafted finish.
    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xb99a61, metalness: 0.68, roughness: 0.3 });
    const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.026, 10, 96), trimMaterial);
    lowerBand.rotation.x = Math.PI / 2;
    lowerBand.position.y = -0.61;
    group.add(lowerBand);
    const shoulderBand = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.022, 10, 96), trimMaterial);
    shoulderBand.rotation.x = Math.PI / 2;
    shoulderBand.position.y = 0.69;
    group.add(shoulderBand);
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.55, 0.13, 64),
      new THREE.MeshStandardMaterial({ color: 0x173a2b, roughness: 0.52, metalness: 0.08 })
    );
    foot.position.y = -0.87;
    foot.castShadow = true;
    group.add(foot);
    group.scale.setScalar(1.18);

    // The lid is a softly domed ceramic cap rather than a flat rectangular slab.
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x376a4e, roughness: 0.36, metalness: 0.1 })
    );
    lid.scale.set(0.7, 0.2, 0.7);
    lid.position.set(0, 0.82, 0);
    lid.castShadow = true;
    group.add(lid);

    const brass = new THREE.MeshStandardMaterial({ color: 0xc69a50, metalness: 0.72, roughness: 0.28 });
    const slotFrame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.2), brass);
    slotFrame.position.set(0, 1.015, 0.04);
    group.add(slotFrame);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.57, 0.025, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x251812, roughness: 0.42 })
    );
    slot.position.set(0, 1.041, 0.045);
    group.add(slot);

    const faceTexture = makeFrontTexture();
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 1.24),
      new THREE.MeshStandardMaterial({ map: faceTexture, transparent: true, roughness: 0.78, metalness: 0.04 })
    );
    face.position.set(0, -0.015, 1.015);
    group.add(face);

    // Small brass studs frame the medallion without restoring a box-like silhouette.
    const studGeo = new THREE.SphereGeometry(0.032, 16, 12);
    [[-0.69,0.52],[0.69,0.52],[-0.69,-0.52],[0.69,-0.52]].forEach(([x,y]) => {
      const stud = new THREE.Mesh(studGeo, brass);
      stud.position.set(x, y, 0.79);
      group.add(stud);
    });

    // A fictional paper savings note replaces the generic coin animation.
    const note = new THREE.Group();
    const noteTexture = makeBanknoteTexture();
    const noteMaterial = new THREE.MeshStandardMaterial({ map: noteTexture, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide });
    const noteBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.37, 0.012), new THREE.MeshStandardMaterial({ color: 0xd5b879, roughness: 0.88 }));
    const noteFront = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.37), noteMaterial);
    noteFront.position.z = 0.007;
    const noteBack = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.37), noteMaterial);
    noteBack.position.z = -0.007;
    noteBack.rotation.y = Math.PI;
    note.add(noteBody, noteFront, noteBack);
    note.position.set(0.04, 1.65, 0.12);
    note.visible = false;
    group.add(note);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 64),
      new THREE.MeshBasicMaterial({ color: 0x254637, transparent: true, opacity: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.04;
    floor.scale.set(1.15, 0.56, 1);
    scene.add(floor);

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const clock = new THREE.Clock();
    let frame = 0;
    let action = 'idle';
    let actionStart = 0;
    let lastState = 'idle';
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      group.position.y = Math.sin(elapsed * 1.35) * 0.045;
      group.rotation.y = -0.12 + Math.sin(elapsed * 0.42) * 0.055;
      group.rotation.x = Math.sin(elapsed * 0.7) * 0.018;

      if (action === 'deposit') {
        const p = Math.min((elapsed - actionStart) / 0.95, 1);
        note.visible = p < 1;
        note.position.y = 1.7 - p * 0.83;
        note.rotation.z = Math.sin(p * Math.PI * 7) * 0.22;
        note.rotation.y = Math.sin(p * Math.PI * 5) * 0.3;
        const bounce = Math.sin(p * Math.PI) * 0.2;
        group.position.y += bounce;
        group.rotation.z = Math.sin(p * Math.PI * 5) * 0.055 * (1 - p);
        if (p >= 1) action = 'idle';
      } else if (action === 'break') {
        const p = Math.min((elapsed - actionStart) / 1.35, 1);
        group.rotation.z = Math.sin(p * Math.PI * 13) * 0.09 * (1 - p);
        group.position.x = Math.sin(p * Math.PI * 10) * 0.045 * (1 - p);
        // The lid lifts and tilts open after the short shake.
        const opening = Math.max(0, Math.min((p - 0.2) / 0.8, 1));
        lid.position.y = 0.82 + opening * 0.58;
        lid.rotation.z = -opening * 0.42;
        lid.rotation.x = opening * 0.18;
        if (p >= 1) {
          action = 'idle';
          group.position.x = 0;
          group.rotation.z = 0;
        }
      } else {
        group.position.x = 0;
        group.rotation.z = 0;
        note.visible = false;
      }
      renderer.render(scene, camera);
    };
    animate();

    sceneApi.current = {
      play(next) {
        action = next;
        actionStart = clock.getElapsedTime();
        if (next === 'deposit') {
          lid.position.set(0, 0.82, 0);
          lid.rotation.set(0, 0, 0);
          note.visible = true;
          note.position.set(0.04, 1.7, 0.12);
          note.rotation.set(0, 0, 0);
        }
      }
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      faceTexture.dispose();
      noteTexture.dispose();
      bodyGeometry.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => {
            if (material.map && material.map !== faceTexture) material.map.dispose();
            material.dispose();
          });
        }
      });
      sceneApi.current = null;
    };
  }, []);

  useEffect(() => {
    if (state !== 'idle' && sceneApi.current) sceneApi.current.play(state);
  }, [state]);

  return (
    <div className={`kolo-stage kolo-three-stage ${compact ? 'compact' : ''} ${state}`}>
      <div className="kolo-three-aura" />
      <div className="kolo-three-grain" />
      <div ref={mountRef} className="kolo-three-mount" />
      <span className="kolo-three-spark spark-a">✦</span>
      <span className="kolo-three-spark spark-b">✧</span>
      <span className="kolo-three-caption">HAND-CRAFTED • MADE OF HOME</span>
      <div className="kolo-three-fallback">Your browser could not start the 3D preview.</div>
    </div>
  );
}
