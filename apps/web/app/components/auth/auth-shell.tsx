import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from 'next-themes';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface AuthShellProps {
	children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<div className="min-h-screen bg-background kinko-canvas-dots text-foreground flex flex-col">
			<header className="flex items-center justify-end px-5 py-4">
				<button
					type="button"
					aria-label="Toggle theme"
					onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
					className="p-2 rounded-lg border border-border/80 bg-card text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					{resolvedTheme === 'dark' ? (
						<Sun className="size-4" aria-hidden="true" />
					) : (
						<Moon className="size-4" aria-hidden="true" />
					)}
				</button>
			</header>

			<main className="flex-1 flex flex-col items-center justify-center px-4 pb-12 pt-4">
				<motion.div
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
					className="flex items-center gap-2.5 mb-7"
				>
					<Link
						to="/"
						className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
					>
						<div className="size-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-[var(--shadow-card)]">
							<svg
								width="18"
								height="18"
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
						<span translate="no" className="text-lg font-semibold tracking-tight">
							Kinko
						</span>
					</Link>
				</motion.div>

				<div className="w-full max-w-[400px]">{children}</div>
			</main>
		</div>
	);
}
