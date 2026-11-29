import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

import './InTension.css';

const COLUMNS = 47;
const ROWS = 27;
const RED_ROW = Math.floor(ROWS * 0.48);
const STEP_DURATION = 1000 / 60;

export default function InTension() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const resetRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    let width = 0;
    let height = 0;
    let points = [];
    let grab = null;

    let frameId = 0;
    let lastTime = null;
    let accumulator = 0;

    const pointer = { x: 0, y: 0 };

    function releaseGrab() {
      const pointerId = grab?.pointerId;

      grab = null;
      canvas.classList.remove('is-dragging');

      if (
        pointerId !== undefined &&
        canvas.hasPointerCapture(pointerId)
      ) {
        canvas.releasePointerCapture(pointerId);
      }
    }

    function createWeave() {
      releaseGrab();

      points = [];

      for (let row = 0; row < ROWS; row++) {
        for (let column = 0; column < COLUMNS; column++) {
          const u = column / (COLUMNS - 1);
          const v = row / (ROWS - 1);

          const x = width * (0.1 + 0.8 * u);
          const y =
            height * (0.17 + 0.58 * v) +
            Math.sin(u * Math.PI) * height * 0.07;

          points.push({
            x,
            y,
            originX: x,
            originY: y,
            velocityX: 0,
            velocityY: 0,
            forceX: 0,
            forceY: 0,
            pinned: column === 0 || column === COLUMNS - 1,
          });
        }
      }

      accumulator = 0;
      lastTime = null;
    }

    function drawThread(indices, colour, thickness) {
      context.beginPath();
      context.strokeStyle = colour;
      context.lineWidth = thickness;

      indices.forEach((index, position) => {
        const point = points[index];

        if (position === 0) {
          context.moveTo(point.x, point.y);
        } else {
          context.lineTo(point.x, point.y);
        }
      });

      context.stroke();
    }

    function draw() {
      context.clearRect(0, 0, width, height);

      for (let column = 0; column < COLUMNS; column++) {
        const indices = [];

        for (let row = 0; row < ROWS; row++) {
          indices.push(row * COLUMNS + column);
        }

        drawThread(indices, 'rgba(48, 46, 40, 0.32)', 0.65);
      }

      for (let row = 0; row < ROWS; row++) {
        const indices = [];

        for (let column = 0; column < COLUMNS; column++) {
          indices.push(row * COLUMNS + column);
        }

        const isRed = row === RED_ROW;

        drawThread(
          indices,
          isRed ? '#bb3927' : 'rgba(48, 46, 40, 0.45)',
          isRed ? 2 : 0.75,
        );
      }

      const anchorIndices = [
        RED_ROW * COLUMNS,
        RED_ROW * COLUMNS + COLUMNS - 1,
      ];

      context.fillStyle = '#bb3927';

      anchorIndices.forEach((index) => {
        const point = points[index];

        context.beginPath();
        context.arc(point.x, point.y, 3, 0, Math.PI * 2);
        context.fill();
      });
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();

      width = bounds.width;
      height = bounds.height;

      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        2,
      );

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);

      context.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0,
      );

      createWeave();
      draw();
    }

    function applySpring(a, b) {
      const restingX = b.originX - a.originX;
      const restingY = b.originY - a.originY;

      const stretchX = b.x - a.x - restingX;
      const stretchY = b.y - a.y - restingY;

      const stiffness = 0.16;

      a.forceX += stretchX * stiffness;
      a.forceY += stretchY * stiffness;

      b.forceX -= stretchX * stiffness;
      b.forceY -= stretchY * stiffness;
    }

    function simulate() {
      // Each point gently returns toward its original position.
      points.forEach((point) => {
        point.forceX = (point.originX - point.x) * 0.006;
        point.forceY = (point.originY - point.y) * 0.006;
      });

      // Neighbours transmit movement across the weave.
      for (let row = 0; row < ROWS; row++) {
        for (let column = 0; column < COLUMNS; column++) {
          const index = row * COLUMNS + column;

          if (column < COLUMNS - 1) {
            applySpring(points[index], points[index + 1]);
          }

          if (row < ROWS - 1) {
            applySpring(
              points[index],
              points[index + COLUMNS],
            );
          }
        }
      }

      const damping = reducedMotion.matches ? 0.8 : 0.974;

      points.forEach((point, index) => {
        if (point.pinned) return;

        if (grab) {
          const column = index % COLUMNS;
          const row = Math.floor(index / COLUMNS);

          const distance = Math.hypot(
            column - grab.column,
            row - grab.row,
          );

          const influence = Math.exp(
            -(distance * distance) / 8,
          );

          const targetX =
            pointer.x -
            grab.offsetX +
            point.originX -
            grab.originX;

          const targetY =
            pointer.y -
            grab.offsetY +
            point.originY -
            grab.originY;

          point.forceX +=
            (targetX - point.x) * influence * 0.13;

          point.forceY +=
            (targetY - point.y) * influence * 0.13;
        }

        point.velocityX =
          (point.velocityX + point.forceX) * damping;

        point.velocityY =
          (point.velocityY + point.forceY) * damping;

        point.x += point.velocityX;
        point.y += point.velocityY;
      });
    }

    function animate(time) {
      if (lastTime === null) lastTime = time;

      accumulator += Math.min(time - lastTime, 50);
      lastTime = time;

      // Fixed steps keep the physics consistent across refresh rates.
      while (accumulator >= STEP_DURATION) {
        simulate();
        accumulator -= STEP_DURATION;
      }

      draw();
      frameId = window.requestAnimationFrame(animate);
    }

    function updatePointer(event) {
      const bounds = canvas.getBoundingClientRect();

      pointer.x = Math.max(
        0,
        Math.min(width, event.clientX - bounds.left),
      );

      pointer.y = Math.max(
        0,
        Math.min(height, event.clientY - bounds.top),
      );
    }

    function handlePointerDown(event) {
      if (grab) return;
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      updatePointer(event);

      let nearestIndex = -1;
      let nearestDistance = Infinity;

      points.forEach((point, index) => {
        if (point.pinned) return;

        const distance = Math.hypot(
          point.x - pointer.x,
          point.y - pointer.y,
        );

        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });

      if (nearestIndex < 0 || nearestDistance > 45) return;

      const point = points[nearestIndex];

      grab = {
        pointerId: event.pointerId,
        column: nearestIndex % COLUMNS,
        row: Math.floor(nearestIndex / COLUMNS),
        originX: point.originX,
        originY: point.originY,
        offsetX: pointer.x - point.x,
        offsetY: pointer.y - point.y,
      };

      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-dragging');
    }

    function handlePointerMove(event) {
      if (grab?.pointerId === event.pointerId) {
        updatePointer(event);
      }
    }

    function handlePointerEnd(event) {
      if (grab?.pointerId === event.pointerId) {
        releaseGrab();
      }
    }

    function handleKeyDown(event) {
      if (event.code !== 'Space') return;

      event.preventDefault();

      if (event.repeat) return;

      points.forEach((point) => {
        if (point.pinned) return;

        const distance = Math.hypot(
          (point.originX - width / 2) / 1.3,
          point.originY - height / 2,
        );

        const strength = reducedMotion.matches ? 2 : 8;

        point.velocityY +=
          Math.exp(-(distance * distance) / 6000) *
          strength;
      });
    }

    function reset() {
      createWeave();
      draw();
    }

    resetRef.current = reset;

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointercancel', handlePointerEnd);
    canvas.addEventListener(
      'lostpointercapture',
      handlePointerEnd,
    );
    canvas.addEventListener('keydown', handleKeyDown);

    window.addEventListener('blur', releaseGrab);

    const observer = new ResizeObserver(resize);

    resize();
    observer.observe(canvas);

    frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      releaseGrab();

      canvas.removeEventListener(
        'pointerdown',
        handlePointerDown,
      );
      canvas.removeEventListener(
        'pointermove',
        handlePointerMove,
      );
      canvas.removeEventListener('pointerup', handlePointerEnd);
      canvas.removeEventListener(
        'pointercancel',
        handlePointerEnd,
      );
      canvas.removeEventListener(
        'lostpointercapture',
        handlePointerEnd,
      );
      canvas.removeEventListener('keydown', handleKeyDown);

      window.removeEventListener('blur', releaseGrab);

      resetRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
          const timeline = gsap.timeline({
            defaults: {
              ease: 'power3.out',
            },
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 75%',
              once: true,
            },
          });

          timeline
            .from('.in-tension__heading', {
              y: 28,
              opacity: 0,
              duration: 0.9,
            })
            .from(
              canvasRef.current,
              {
                clipPath: 'inset(0% 100% 0% 0%)',
                duration: 1.8,
                ease: 'power2.inOut',
              },
              '-=0.4',
            )
            .from(
              '.in-tension__instruction',
              {
                y: 8,
                opacity: 0,
                duration: 0.7,
              },
              '-=0.3',
            );
        },
      );

      return () => media.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="experiment-001"
      ref={sectionRef}
      className="in-tension"
      aria-labelledby="in-tension-title"
    >
      <div className="in-tension__header">
        <div className="in-tension__heading">
          <p className="in-tension__eyebrow">
            001 / Threads, resistance & release
          </p>

          <h2 id="in-tension-title" className="in-tension__title">
            In Tension.
          </h2>
        </div>

        <button
          type="button"
          className="in-tension__reset"
          onClick={() => resetRef.current?.()}
        >
          Reset
        </button>
      </div>

      <canvas
        ref={canvasRef}
        className="in-tension__canvas"
        tabIndex={0}
        aria-label="Interactive fabric with one red thread"
        aria-describedby="in-tension-instructions"
      />

      <p
        id="in-tension-instructions"
        className="in-tension__instruction"
      >
        Press into the weave. Pull gently. Let go.
        <span>
          Keyboard: focus the weave and press Space to ripple.
        </span>
      </p>

      <div className="in-tension__footer">
        <p className="in-tension__caption">
          A study in holding on, and letting go.
        </p>

        <p className="in-tension__techniques">
          Canvas · spring physics · GSAP
        </p>
      </div>
    </section>
  );
}