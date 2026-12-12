import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from 'next-themes';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ParticleCanvas } from '../ui/particle-canvas';

interface AuthShellProps {
	children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
	const { resolvedTheme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	const isDark = mounted && resolvedTheme === 'dark';

	return (
		<div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-x-hidden">
			<ParticleCanvas />

			<header className="relative z-10 flex items-center justify-between px-6 py-5">
				<Link
					to="/"
					className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
				>
					<div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-[var(--shadow-card)]">
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.9"
							aria-hidden="true"
						>
							<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
							<circle cx="12" cy="12" r="3.2" />
							<path d="M12 6v2.8M12 15.2V18M6 12h2.8M15.2 12H18" />
						</svg>
					</div>
					<span
						translate="no"
						className="text-base font-medium tracking-[-0.015em]"
					>
						Kinko
					</span>
				</Link>

				<button
					type="button"
					aria-label="Toggle theme"
					onClick={() => setTheme(isDark ? 'light' : 'dark')}
					className="p-2 rounded-lg border border-border bg-card/80 backdrop-blur-sm text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					{isDark ? (
						<Sun className="size-4" aria-hidden="true" />
					) : (
						<Moon className="size-4" aria-hidden="true" />
					)}
				</button>
			</header>

			<main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-16 pt-4">
				<motion.div
					initial={{ opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
					className="w-full max-w-[400px]"
				>
					{children}
				</motion.div>
			</main>
		</div>
	);
}
