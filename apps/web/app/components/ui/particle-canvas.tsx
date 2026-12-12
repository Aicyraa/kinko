import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

interface Particle {
	x: number;
	y: number;
	vx: number;
	vy: number;
	radius: number;
	alpha: number;
	depth: number;
}

export function ParticleCanvas() {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const { resolvedTheme } = useTheme();

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const reducedMotion = window.matchMedia(
			'(prefers-reduced-motion: reduce)',
		).matches;

		let width = window.innerWidth;
		let height = window.innerHeight;
		let dpr = Math.min(window.devicePixelRatio || 1, 2);

		const particles: Particle[] = Array.from({ length: 70 }, () => ({
			x: Math.random() * width,
			y: Math.random() * height,
			vx: (Math.random() - 0.5) * 0.22,
			vy: (Math.random() - 0.5) * 0.22,
			radius: 0.75 + Math.random() * 1.45,
			alpha: 0.08 + Math.random() * 0.32,
			depth: 0.4 + Math.random() * 0.8,
		}));

		const pointer = { x: width / 2, y: height / 2, active: false };

		function resize() {
			if (!canvas || !ctx) return;
			width = window.innerWidth;
			height = window.innerHeight;
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.floor(width * dpr);
			canvas.height = Math.floor(height * dpr);
			canvas.style.width = `${width}px`;
			canvas.style.height = `${height}px`;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}

		function onPointerMove(e: PointerEvent) {
			pointer.x = e.clientX;
			pointer.y = e.clientY;
			pointer.active = true;
		}

		function onPointerLeave() {
			pointer.active = false;
		}

		const ink = resolvedTheme === 'light' ? '34, 33, 36' : '240, 242, 240';

		function drawFrame(animate: boolean) {
			if (!ctx) return;
			ctx.clearRect(0, 0, width, height);

			for (const p of particles) {
				if (animate) {
					p.x += p.vx * p.depth;
					p.y += p.vy * p.depth;

					if (pointer.active) {
						const dx = p.x - pointer.x;
						const dy = p.y - pointer.y;
						const distSq = dx * dx + dy * dy;
						if (distSq > 0 && distSq < 18_000) {
							const force = (1 - distSq / 18_000) * 0.35;
							const dist = Math.sqrt(distSq);
							p.x += (dx / dist) * force;
							p.y += (dy / dist) * force;
						}
					}

					if (p.x < -10) p.x = width + 10;
					if (p.x > width + 10) p.x = -10;
					if (p.y < -10) p.y = height + 10;
					if (p.y > height + 10) p.y = -10;
				}

				ctx.beginPath();
				ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
				ctx.fillStyle = `rgba(${ink}, ${p.alpha})`;
				ctx.fill();
			}
		}

		resize();
		window.addEventListener('resize', resize);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		window.addEventListener('pointerleave', onPointerLeave);

		if (reducedMotion) {
			drawFrame(false);
			return () => {
				window.removeEventListener('resize', resize);
				window.removeEventListener('pointermove', onPointerMove);
				window.removeEventListener('pointerleave', onPointerLeave);
			};
		}

		let rafId = 0;
		const tick = () => {
			drawFrame(true);
			rafId = window.requestAnimationFrame(tick);
		};
		rafId = window.requestAnimationFrame(tick);

		return () => {
			window.cancelAnimationFrame(rafId);
			window.removeEventListener('resize', resize);
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('pointerleave', onPointerLeave);
		};
	}, [resolvedTheme]);

	return (
		<canvas
			ref={canvasRef}
			className="pointer-events-none fixed inset-0 z-0"
		/>
	);
}
