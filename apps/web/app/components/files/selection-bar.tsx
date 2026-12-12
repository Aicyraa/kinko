import { FolderArchive, FolderInput, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../ui/button';

interface SelectionBarProps {
	count: number;
	onMove: () => void;
	onDownloadZip: () => void;
	isZipDownloading?: boolean;
	onDelete: () => void;
	onClear: () => void;
}

export function SelectionBar({
	count,
	onMove,
	onDownloadZip,
	isZipDownloading = false,
	onDelete,
	onClear,
}: SelectionBarProps) {
	return (
		<AnimatePresence>
			{count > 0 && (
				<motion.div
					role="region"
					aria-label="Bulk selection actions"
					initial={{ opacity: 0, y: -6 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -6 }}
					transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
					className="rounded-xl border border-border bg-card shadow-[var(--shadow-card)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
				>
					<span className="text-xs font-mono tabular-nums font-medium text-foreground">
						{count} selected
					</span>

					<div className="flex flex-wrap items-center gap-1.5">
						<Button
							type="button"
							variant="outline"
							size="xs"
							disabled={isZipDownloading}
							onClick={onDownloadZip}
						>
							<FolderArchive className="size-3.5" aria-hidden="true" />
							<span>{isZipDownloading ? 'Zipping…' : 'Download ZIP'}</span>
						</Button>

						<Button type="button" variant="outline" size="xs" onClick={onMove}>
							<FolderInput className="size-3.5" aria-hidden="true" />
							<span>Move</span>
						</Button>

						<Button
							type="button"
							variant="outline"
							size="xs"
							onClick={onDelete}
							className="text-destructive hover:text-destructive"
						>
							<Trash2 className="size-3.5" aria-hidden="true" />
							<span>Delete</span>
						</Button>

						<button
							type="button"
							aria-label="Clear selection"
							onClick={onClear}
							className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<X className="size-3.5" aria-hidden="true" />
						</button>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
