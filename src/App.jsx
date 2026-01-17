import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // Physics State
  const [tofu, setTofu] = useState({ x: window.innerWidth / 3, y: 200, vx: 0, vy: 0, w: 96, h: 96 });
  const [rock, setRock] = useState({ x: window.innerWidth * 2/3, y: 200, vx: 0, vy: 0, w: 80, h: 80 });
  const [flies, setFlies] = useState([]);
  const [dragTarget, setDragTarget] = useState(null); 
  const [squish, setSquish] = useState({ x: 1, y: 1 });
  
  const reqRef = useRef();
  const stateRef = useRef({ tofu, rock, flies: [] });
  const dragRef = useRef({ startX: 0, startY: 0, lastX: 0, lastY: 0 });

  // Constants
  const GRAVITY = 0.8;
  const FLOOR_LEVEL = window.innerHeight - 100;

  useEffect(() => {
    // Init Fireflies
    const initialFlies = Array.from({ length: 15 }).map(() => ({
      id: Math.random(),
      x: Math.random() * window.innerWidth,
      y: Math.random() * (window.innerHeight - 200),
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      phase: Math.random() * Math.PI * 2
    }));
    setFlies(initialFlies);
    stateRef.current.flies = initialFlies;
  }, []);

  useEffect(() => {
    const loop = () => {
      let { tofu, rock, flies } = stateRef.current;
      
      // --- Entity Physics (Tofu/Rock) ---
      const updateEntity = (ent, name, bounce, friction) => {
        if (dragTarget === name) return ent; 

        ent.vy += GRAVITY;
        ent.vx *= friction;
        ent.vy *= friction;
        ent.x += ent.vx;
        ent.y += ent.vy;

        if (ent.y > FLOOR_LEVEL) {
          ent.y = FLOOR_LEVEL;
          ent.vy *= -bounce;
          if (name === 'tofu' && Math.abs(ent.vy) > 5) {
            setSquish({ x: 1.3, y: 0.7 });
            setTimeout(() => setSquish({ x: 1, y: 1 }), 150);
          }
        }
        if (ent.x < 50 || ent.x > window.innerWidth - 50) {
          ent.vx *= -bounce;
          ent.x = ent.x < 50 ? 50 : window.innerWidth - 50;
        }
        if (Math.abs(ent.vx) < 0.1) ent.vx = 0;
        if (Math.abs(ent.vy) < 0.1 && ent.y === FLOOR_LEVEL) ent.vy = 0;
        return ent;
      };

      // --- Firefly Physics (Wandering) ---
      flies.forEach(f => {
        f.x += f.vx;
        f.y += f.vy;
        
        // Gentle wander
        f.vx += (Math.random() - 0.5) * 0.1;
        f.vy += (Math.random() - 0.5) * 0.1;
        
        // Keep in bounds (soft bounce)
        if (f.x < 0 || f.x > window.innerWidth) f.vx *= -1;
        if (f.y < 0 || f.y > window.innerHeight - 50) f.vy *= -1;
        
        // Speed limit
        const speed = Math.sqrt(f.vx*f.vx + f.vy*f.vy);
        if (speed > 2) { f.vx *= 0.9; f.vy *= 0.9; }
      });

      // --- Collision (Tofu vs Rock) ---
      const dx = tofu.x - rock.x;
      const dy = tofu.y - rock.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = 80;

      if (dist < minDist) {
        const angle = Math.atan2(dy, dx);
        const force = (minDist - dist) * 0.1;
        const pushX = Math.cos(angle) * force;
        const pushY = Math.sin(angle) * force;

        if (dragTarget !== 'tofu') { tofu.vx += pushX; tofu.vy += pushY; }
        if (dragTarget !== 'rock') { rock.vx -= pushX; rock.vy -= pushY; }
      }

      // Update State Refs
      const nextTofu = updateEntity({ ...tofu }, 'tofu', 0.7, 0.98);
      const nextRock = updateEntity({ ...rock }, 'rock', 0.3, 0.90);
      
      stateRef.current.tofu = nextTofu;
      stateRef.current.rock = nextRock;
      
      // Trigger Render
      setTofu(nextTofu);
      setRock(nextRock);
      setFlies([...flies]); // Trigger re-render for flies

      reqRef.current = requestAnimationFrame(loop);
    };

    reqRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(reqRef.current);
  }, [dragTarget]);

  // ... (Mouse Handlers remain same)
  const handleMouseDown = (e, target) => {
    e.stopPropagation();
    setDragTarget(target);
    dragRef.current = { startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY };
    if (target === 'tofu') setSquish({ x: 0.9, y: 1.1 });
  };

  const handleMouseMove = (e) => {
    if (dragTarget) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      const entity = stateRef.current[dragTarget];
      entity.x = e.clientX;
      entity.y = e.clientY;
      entity.vx = dx * 0.5;
      entity.vy = dy * 0.5;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    }
  };

  const handleMouseUp = () => {
    setDragTarget(null);
    setSquish({ x: 1, y: 1 });
  };

  return (
    <div 
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className="min-h-screen bg-[#fff0f5] overflow-hidden relative cursor-crosshair select-none"
    >
      {/* Floor */}
      <div className="absolute bottom-0 w-full h-[100px] bg-[#ffb7b2] opacity-50"></div>

      {/* Fireflies Layer */}
      {flies.map(f => (
        <div
          key={f.id}
          className="absolute w-2 h-2 bg-yellow-200 rounded-full blur-[1px] animate-pulse transition-transform duration-100 linear"
          style={{
            left: f.x,
            top: f.y,
            boxShadow: '0 0 10px 2px rgba(253, 224, 71, 0.6)'
          }}
        />
      ))}

      {/* Rock */}
      <div
        onMouseDown={(e) => handleMouseDown(e, 'rock')}
        className="absolute w-20 h-20 bg-gray-400 border-4 border-gray-600 rounded-[40%_50%_60%_40%] flex items-center justify-center cursor-grab active:cursor-grabbing shadow-lg origin-center z-10"
        style={{
          left: rock.x - 40,
          top: rock.y - 80,
          transform: `rotate(${rock.vx * 5}deg)`
        }}
      >
        <div className="flex gap-2 mt-4">
           <div className="w-4 h-4 bg-white rounded-full flex items-center justify-center">
             <div className="w-1 h-1 bg-black rounded-full"></div>
           </div>
           <div className="w-5 h-5 bg-white rounded-full flex items-center justify-center">
             <div className="w-1.5 h-1.5 bg-black rounded-full"></div>
           </div>
        </div>
      </div>

      {/* Tofu */}
      <div
        onMouseDown={(e) => handleMouseDown(e, 'tofu')}
        className="absolute w-24 h-24 bg-white border-4 border-[#8a5a5a] rounded-3xl flex items-center justify-center cursor-grab active:cursor-grabbing shadow-[0_10px_20px_rgba(0,0,0,0.1)] transition-transform duration-75 origin-bottom z-20"
        style={{
          left: tofu.x - 48,
          top: tofu.y - 96,
          transform: `scale(${squish.x}, ${squish.y}) rotate(${tofu.vx * 2}deg)`
        }}
      >
        <div className="flex gap-4 mt-2">
          <div className="w-3 h-3 bg-[#8a5a5a] rounded-full relative overflow-hidden">
             <div className="absolute top-0 right-0 w-1 h-1 bg-white rounded-full"></div>
          </div>
          <div className="w-3 h-3 bg-[#8a5a5a] rounded-full relative overflow-hidden">
             <div className="absolute top-0 right-0 w-1 h-1 bg-white rounded-full"></div>
          </div>
        </div>
        <div className="absolute top-12 left-2 w-4 h-2 bg-pink-200 rounded-full blur-sm"></div>
        <div className="absolute top-12 right-2 w-4 h-2 bg-pink-200 rounded-full blur-sm"></div>
      </div>

      <div className="absolute top-10 w-full text-center text-[#8a5a5a]/30 font-bold uppercase tracking-widest text-xs pointer-events-none">
        Evening in the garden
      </div>

    </div>
  );
}