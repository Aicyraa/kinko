const DOT_COUNT = 10;
const ARC_DEGREES = 230;
const ORBIT_RADIUS = 13;

const ORBIT_DOTS = Array.from({ length: DOT_COUNT }, (_, idx) => {
	const t = idx / (DOT_COUNT - 1);
	const angleRad = ((t * ARC_DEGREES - 90) * Math.PI) / 180;
	const cx = 18 + Math.cos(angleRad) * ORBIT_RADIUS;
	const cy = 18 + Math.sin(angleRad) * ORBIT_RADIUS;
	const r = 0.7 + t * 1.45;
	const opacity = 0.2 + t * 0.8;
	return { id: idx, cx, cy, r, opacity };
});

const SIZE_CLASSES = {
	sm: 'size-4',
	md: 'size-7',
	lg: 'size-10',
} as const;

interface OrbitalLoaderProps {
	size?: 'sm' | 'md' | 'lg';
	label?: string;
	className?: string;
}

export function OrbitalLoader({
	size = 'md',
	label,
	className = '',
}: OrbitalLoaderProps) {
	return (
		<div
			role="status"
			className={`inline-flex items-center gap-3 text-sm text-muted-foreground ${className}`}
		>
			<svg
				viewBox="0 0 36 36"
				fill="currentColor"
				aria-hidden="true"
				className={`${SIZE_CLASSES[size]} shrink-0 text-foreground kinko-orbital-spin motion-reduce:animate-none`}
			>
				{ORBIT_DOTS.map((dot) => (
					<circle
						key={dot.id}
						cx={dot.cx}
						cy={dot.cy}
						r={dot.r}
						opacity={dot.opacity}
					/>
				))}
			</svg>
			{label && <span>{label}</span>}
		</div>
	);
}
