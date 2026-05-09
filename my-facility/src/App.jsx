import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function App() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const groupRef = useRef(null);
  const [currentFloor, setCurrentFloor] = useState('ground');
  const [hoveredRoom, setHoveredRoom] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050b1a);
    scene.fog = new THREE.FogExp2(0x050b1a, 0.008);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, containerRef.current.clientWidth / containerRef.current.clientHeight, 0.1, 200);
    camera.position.set(28, 22, 32);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    containerRef.current.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404060, 0.65);
    scene.add(ambientLight);
    const hemiLight = new THREE.HemisphereLight(0x6c7c9c, 0x2a2e3a, 0.5);
    scene.add(hemiLight);
    const mainLight = new THREE.DirectionalLight(0xfff5e0, 1.2);
    mainLight.position.set(18, 28, 12);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 1024;
    mainLight.shadow.mapSize.height = 1024;
    scene.add(mainLight);
    const fillLight = new THREE.PointLight(0x5a6e8a, 0.4);
    fillLight.position.set(0, -2, 0);
    scene.add(fillLight);
    const rimLight = new THREE.PointLight(0xe69a5e, 0.55);
    rimLight.position.set(-12, 14, -18);
    scene.add(rimLight);

    // Ground
    const groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(65, 65),
      new THREE.MeshStandardMaterial({ color: 0x1e2436, roughness: 0.75, metalness: 0.1 })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.2;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);
    const gridHelper = new THREE.GridHelper(70, 20, 0x4a658a, 0x2a3a5a);
    gridHelper.position.y = -0.1;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.35;
    scene.add(gridHelper);

    // Building group
    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    // Foundation and slabs
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(42, 0.4, 32), new THREE.MeshStandardMaterial({ color: 0x2d333f, roughness: 0.4, metalness: 0.2 }));
    foundation.position.set(0, -0.1, 0);
    foundation.castShadow = true;
    group.add(foundation);
    const groundSlab = new THREE.Mesh(new THREE.BoxGeometry(40, 0.25, 30), new THREE.MeshStandardMaterial({ color: 0x3a4155, roughness: 0.6 }));
    groundSlab.position.set(0, 0.2, 0);
    groundSlab.castShadow = true;
    group.add(groundSlab);
    const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 30), new THREE.MeshStandardMaterial({ color: 0x4a5268 }));
    upperSlab.position.set(0, 4.15, 0);
    upperSlab.castShadow = true;
    group.add(upperSlab);
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(41, 0.35, 31), new THREE.MeshStandardMaterial({ color: 0x2c5f7a }));
    roofBase.position.set(0, 8.0, 0);
    roofBase.castShadow = true;
    group.add(roofBase);

    // Room creation
    const createRoom = (x, z, width, depth, height, color, name, floor, emissive = 0) => {
      const floorY = floor === 'ground' ? 0.45 : 4.45;
      const material = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2, emissive: emissive > 0 ? color : 0x000000, emissiveIntensity: emissive });
      const room = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      room.position.set(x, floorY + height / 2, z);
      room.castShadow = true;
      room.receiveShadow = true;
      room.userData = { name, floor, type: 'room' };
      room.visible = floor === currentFloor;
      group.add(room);
      const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth));
      const wireframe = new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: 0x9ab3cf }));
      wireframe.position.copy(room.position);
      wireframe.userData = { parentRoom: name, floor, type: 'wireframe' };
      wireframe.visible = floor === currentFloor;
      group.add(wireframe);
      return { room, wireframe };
    };

    // Ground floor rooms
    createRoom(8, 8, 12, 10, 3.4, 0x3a6ea5, '💧 Water Treatment & Lab', 'ground', 0.05);
    createRoom(20, 8, 12, 10, 3.4, 0xc97e2a, '🏭 Sachet Filling Production', 'ground', 0.03);
    createRoom(8, 22, 8, 6, 3.4, 0x5f6c7a, '📋 Manager\'s Office', 'ground');
    createRoom(2, 22, 6, 6, 3.4, 0x2c7da0, '🔒 Cashier & Security', 'ground');
    createRoom(20, 22, 8, 6, 3.4, 0x6b8f7a, '☕ Staff Room', 'ground');
    createRoom(32, 22, 6, 6, 3.4, 0x9b7e5e, '🚚 Dispatch & Loading', 'ground');
    createRoom(32, 8, 6, 10, 3.4, 0x1f4a7a, '📦 Storage Tanks', 'ground', 0.08);

    // Upper floor rooms
    createRoom(8, 8, 14, 12, 3.3, 0xd4b87a, '🛋️ Living Room', 'upper');
    createRoom(8, 24, 8, 6, 3.3, 0x8aa87a, '🍳 Kitchen', 'upper');
    createRoom(24, 24, 8, 6, 3.3, 0xb38fcf, '🛏️ Master Bedroom + Ensuite', 'upper');
    createRoom(32, 24, 6, 6, 3.3, 0x6f9fbf, '🛌 Bedroom 2', 'upper');
    createRoom(32, 16, 6, 6, 3.3, 0x8a8e9e, '🛌 Bedroom 3', 'upper');
    createRoom(24, 8, 8, 10, 3.3, 0x9a4a4a, '👔 CEO Private Office', 'upper', 0.04);
    createRoom(2, 24, 4, 6, 3.3, 0x5a9ed4, '🚿 Bathrooms', 'upper');

    // Equipment: Tanks
    const addTank = (x, z, radius, height, color, floor, yOff = 0) => {
      const yBase = floor === 'ground' ? 0.45 : 4.45;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32), new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.3 }));
      tank.position.set(x, yBase + yOff + height / 2, z);
      tank.castShadow = true;
      tank.userData = { floor, type: 'equipment' };
      tank.visible = floor === currentFloor;
      group.add(tank);
      const bandMat = new THREE.MeshStandardMaterial({ color: 0xccccdd, metalness: 0.85 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.05, 0.08, 32, 64), bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = height * 0.3;
      tank.add(band);
      const band2 = band.clone();
      band2.position.y = height * 0.7;
      tank.add(band2);
    };
    addTank(-14, 10, 1.6, 2.8, 0x5a8ec9, 'ground', 0);
    addTank(-10, 10, 1.6, 2.8, 0x5a8ec9, 'ground', 0);
    addTank(-14, 6, 1.6, 2.8, 0x5a8ec9, 'ground', 0);
    addTank(-10, 6, 1.6, 2.8, 0x5a8ec9, 'ground', 0);

    // Filling machines
    const machineMat = new THREE.MeshStandardMaterial({ color: 0xbc9a6c, metalness: 0.65 });
    const addMachine = (x, z, floor) => {
      const yBase = floor === 'ground' ? 0.45 : 4.45;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), machineMat);
      base.position.set(x, yBase + 0.2, z);
      base.castShadow = true;
      base.userData = { floor, type: 'machine' };
      base.visible = floor === currentFloor;
      group.add(base);
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xddccaa, metalness: 0.8 }));
      column.position.set(x, yBase + 0.8, z);
      column.castShadow = true;
      column.userData = { floor, type: 'machine' };
      column.visible = floor === currentFloor;
      group.add(column);
    };
    addMachine(23, 7, 'ground');
    addMachine(26, 7, 'ground');
    addMachine(23, 10, 'ground');
    addMachine(26, 10, 'ground');

    // Desks
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
    const addDesk = (x, z, floor, rot = 0) => {
      const yBase = floor === 'ground' ? 0.45 : 4.45;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.9), deskMat);
      desk.position.set(x, yBase + 0.1, z);
      desk.rotation.y = rot;
      desk.castShadow = true;
      desk.userData = { floor, type: 'desk' };
      desk.visible = floor === currentFloor;
      group.add(desk);
    };
    addDesk(9, 21.5, 'ground', 0);
    addDesk(26, 12.5, 'upper', 1.2);

    // Floating particles
    const particleCount = 400;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i*3] = (Math.random() - 0.5) * 28;
      particlePositions[i*3+1] = Math.random() * 7;
      particlePositions[i*3+2] = (Math.random() - 0.5) * 22;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({ color: 0x6ab0ff, size: 0.08, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.userData = { type: 'particles' };
    group.add(particles);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.8;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.target.set(0, 3.5, 0);
    controls.maxPolarAngle = Math.PI / 2.2;
    controlsRef.current = controls;

    // Raycaster for hover
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onMouseMove = (event) => {
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(group.children, true);
      group.children.forEach(child => {
        if (child.userData?.type === 'room' && child.material) {
          child.material.emissiveIntensity = child.userData.originalEmissive || 0;
        }
        if (child.userData?.type === 'wireframe' && child.material) {
          child.material.color.setHex(0x9ab3cf);
        }
      });
      let hovered = null;
      for (let obj of intersects) {
        let current = obj.object;
        while (current.parent !== group && current.parent !== null) current = current.parent;
        if (current.userData?.type === 'room') {
          hovered = current.userData.name;
          if (current.userData.originalEmissive === undefined) current.userData.originalEmissive = current.material.emissiveIntensity;
          current.material.emissiveIntensity = 0.45;
          group.children.forEach(child => {
            if (child.userData?.parentRoom === current.userData.name && child.material) {
              child.material.color.setHex(0xffaa66);
            }
          });
          break;
        }
      }
      setHoveredRoom(hovered);
    };
    containerRef.current.addEventListener('mousemove', onMouseMove);

    // Animation loop
    let time = 0;
    const animate = () => {
      requestAnimationFrame(animate);
      time += 0.016;
      const positions = particleGeo.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        positions[i*3+1] += 0.002;
        if (positions[i*3+1] > 7) positions[i*3+1] = 0;
      }
      particleGeo.attributes.position.needsUpdate = true;
      particles.rotation.y = time * 0.05;
      group.children.forEach(child => {
        if (child.isMesh && child.geometry.type === 'CylinderGeometry' && child.userData?.type === 'equipment') {
          child.rotation.y = time * 0.2;
        }
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      containerRef.current?.removeEventListener('mousemove', onMouseMove);
      controls.dispose();
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.children.forEach(child => {
        if (child.userData?.floor) child.visible = child.userData.floor === currentFloor;
      });
    }
  }, [currentFloor]);

  const toggleAutoRotate = () => {
    setAutoRotate(prev => !prev);
    if (controlsRef.current) controlsRef.current.autoRotate = !autoRotate;
  };
  const resetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(28, 22, 32);
      controlsRef.current.target.set(0, 3.5, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative', fontFamily: 'system-ui' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', top: 20, left: 20, backgroundColor: 'rgba(12,18,28,0.85)', backdropFilter: 'blur(10px)', padding: '18px 24px', borderRadius: 20, color: '#eef4ff', border: '1px solid rgba(100,150,200,0.3)' }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 12 }}>💧 S.E. Global Water Facility</div>
        <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <button onClick={() => setCurrentFloor('ground')} style={{ padding: '8px 18px', borderRadius: 40, border: 'none', backgroundColor: currentFloor === 'ground' ? '#2d7f9e' : 'rgba(40,50,70,0.8)', color: '#fff', cursor: 'pointer' }}>🏭 Ground Floor</button>
          <button onClick={() => setCurrentFloor('upper')} style={{ padding: '8px 18px', borderRadius: 40, border: 'none', backgroundColor: currentFloor === 'upper' ? '#2d7f9e' : 'rgba(40,50,70,0.8)', color: '#fff', cursor: 'pointer' }}>🏠 Upper Floor</button>
          <button onClick={toggleAutoRotate} style={{ padding: '8px 18px', borderRadius: 40, border: 'none', backgroundColor: autoRotate ? '#4a6a8a' : 'rgba(40,50,70,0.8)', color: '#fff', cursor: 'pointer' }}>{autoRotate ? '⏸️ Pause Rotation' : '▶️ Auto-Rotate'}</button>
          <button onClick={resetView} style={{ padding: '8px 18px', borderRadius: 40, border: 'none', backgroundColor: 'rgba(60,80,110,0.8)', color: '#fff', cursor: 'pointer' }}>🎯 Reset View</button>
        </div>
        <div style={{ fontSize: 12, color: '#bbccff' }}>🖱️ Drag to rotate | Scroll to zoom | Hover over rooms</div>
      </div>
      {hoveredRoom && (
        <div style={{ position: 'absolute', top: 100, right: 24, backgroundColor: 'rgba(10,20,35,0.95)', backdropFilter: 'blur(12px)', padding: '16px 24px', borderRadius: 24, color: '#6ab0ff', border: '1px solid #3a7caa', maxWidth: 260 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>📍 {hoveredRoom}</div>
          <div style={{ fontSize: 11, color: '#aaccff', marginTop: 8 }}>
            {hoveredRoom.includes('Treatment') && 'Advanced filtration & lab'}
            {hoveredRoom.includes('Filling') && 'High-speed sachet filling'}
            {hoveredRoom.includes('CEO') && 'Executive suite'}
            {hoveredRoom.includes('Master') && 'Luxury ensuite bedroom'}
            {!hoveredRoom.includes('Treatment') && !hoveredRoom.includes('Filling') && !hoveredRoom.includes('CEO') && !hoveredRoom.includes('Master') && 'Modern facility zone'}
          </div>
        </div>
      )}
    </div>
  );
}
