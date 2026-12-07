import {
	ArrowRight,
	FileText,
	FolderOpen,
	FolderPlus,
	Home,
	Loader2,
	Moon,
	Search,
	Settings,
	SlidersHorizontal,
	Star,
	Sun,
	Trash2,
	Upload,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import {
	type ComponentType,
	type KeyboardEvent,
	useEffect,
	useMemo,
	useState,
} from 'react';
import { useNavigate } from 'react-router';
import { useSearchFiles } from '../../hooks/use-search';
import { type FileItem, formatBytes, formatDate } from '../../lib/api';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';

interface CommandPaletteProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	tenantId: string | undefined;
	onUploadFiles: () => void;
	onNewFolder: () => void;
}

interface PaletteEntry {
	id: string;
	label: string;
	hint?: string;
	icon: ComponentType<{ className?: string }>;
	section: 'actions' | 'navigate' | 'files';
	onSelect: () => void;
}

function getFileExtension(name: string): string {
	const parts = name.split('.');
	if (parts.length < 2) return 'FILE';
	return (parts.pop() || 'FILE').toUpperCase().slice(0, 5);
}

export function CommandPalette({
	open,
	onOpenChange,
	tenantId,
	onUploadFiles,
	onNewFolder,
}: CommandPaletteProps) {
	const navigate = useNavigate();
	const { resolvedTheme, setTheme } = useTheme();
	const [query, setQuery] = useState('');
	const [debouncedQuery, setDebouncedQuery] = useState('');
	const [activeIndex, setActiveIndex] = useState(0);

	useEffect(() => {
		if (!open) {
			setQuery('');
			setDebouncedQuery('');
			setActiveIndex(0);
			return;
		}
		const timer = window.setTimeout(() => {
			setDebouncedQuery(query.trim());
		}, 200);
		return () => window.clearTimeout(timer);
	}, [open, query]);

	const searchQuery = useSearchFiles(
		open && debouncedQuery.length > 0 ? tenantId : undefined,
		{
			q: debouncedQuery,
			type: 'all',
			dateFrom: '',
			dateTo: '',
			page: 1,
			limit: 8,
		},
	);

	const entries = useMemo<PaletteEntry[]>(() => {
		const trimmed = query.trim();
		if (trimmed.length === 0) {
			return [
				{
					id: 'action-upload',
					label: 'Upload files',
					hint: 'Current folder',
					icon: Upload,
					section: 'actions',
					onSelect: () => {
						onOpenChange(false);
						onUploadFiles();
					},
				},
				{
					id: 'action-folder',
					label: 'New folder',
					hint: 'Current folder',
					icon: FolderPlus,
					section: 'actions',
					onSelect: () => {
						onOpenChange(false);
						onNewFolder();
					},
				},
				{
					id: 'action-advanced-search',
					label: 'Advanced search',
					hint: 'Filter by type, size & date',
					icon: SlidersHorizontal,
					section: 'actions',
					onSelect: () => {
						onOpenChange(false);
						navigate('/search');
					},
				},
				{
					id: 'action-theme',
					label:
						resolvedTheme === 'dark'
							? 'Switch to light mode'
							: 'Switch to dark mode',
					icon: resolvedTheme === 'dark' ? Sun : Moon,
					section: 'actions',
					onSelect: () => {
						setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
						onOpenChange(false);
					},
				},
				{
					id: 'nav-files',
					label: 'My Files',
					icon: FolderOpen,
					section: 'navigate',
					onSelect: () => {
						onOpenChange(false);
						navigate('/files');
					},
				},
				{
					id: 'nav-home',
					label: 'Home',
					icon: Home,
					section: 'navigate',
					onSelect: () => {
						onOpenChange(false);
						navigate('/dashboard');
					},
				},
				{
					id: 'nav-favorites',
					label: 'Favorites',
					icon: Star,
					section: 'navigate',
					onSelect: () => {
						onOpenChange(false);
						navigate('/favorites');
					},
				},
				{
					id: 'nav-trash',
					label: 'Trash',
					icon: Trash2,
					section: 'navigate',
					onSelect: () => {
						onOpenChange(false);
						navigate('/trash');
					},
				},
				{
					id: 'nav-settings',
					label: 'Settings',
					icon: Settings,
					section: 'navigate',
					onSelect: () => {
						onOpenChange(false);
						navigate('/settings');
					},
				},
			];
		}

		const files: FileItem[] = searchQuery.data?.items ?? [];
		const fileEntries: PaletteEntry[] = files.map((file) => ({
			id: `file-${file.id}`,
			label: file.name,
			hint: `${getFileExtension(file.name)} · ${formatBytes(file.sizeBytes)} · ${formatDate(file.updatedAt)}`,
			icon: FileText,
			section: 'files',
			onSelect: () => {
				onOpenChange(false);
				navigate(file.folderId ? `/files/${file.folderId}` : '/files');
			},
		}));

		fileEntries.push({
			id: 'search-all',
			label: `Search all files for "${trimmed}"`,
			hint: 'Open full search',
			icon: Search,
			section: 'actions',
			onSelect: () => {
				onOpenChange(false);
				navigate(`/search?q=${encodeURIComponent(trimmed)}`);
			},
		});

		return fileEntries;
	}, [
		navigate,
		onNewFolder,
		onOpenChange,
		onUploadFiles,
		query,
		resolvedTheme,
		searchQuery.data?.items,
		setTheme,
	]);

	function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		if (entries.length === 0) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActiveIndex((prev) => (prev + 1) % entries.length);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			entries[activeIndex]?.onSelect();
		}
	}

	const isSearching = query.trim().length > 0;
	const actionEntries = entries.filter((e) => e.section === 'actions');
	const navEntries = entries.filter((e) => e.section === 'navigate');
	const fileEntries = entries.filter((e) => e.section === 'files');

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg p-0 gap-0 overflow-hidden border-border/90 bg-card shadow-[var(--shadow-elevated)] [&>button]:hidden">
				<DialogTitle className="sr-only">Search and command palette</DialogTitle>

				<div className="flex items-center gap-2.5 px-4 h-12 border-b border-border">
					<Search
						className="size-4 text-muted-foreground shrink-0"
						aria-hidden="true"
					/>
					<input
						type="text"
						autoFocus
						value={query}
						onChange={(e) => {
							setQuery(e.target.value);
							setActiveIndex(0);
						}}
						onKeyDown={handleKeyDown}
						placeholder="Search files or jump to…"
						aria-label="Command palette search"
						className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
					/>
					{searchQuery.isFetching ? (
						<Loader2
							className="size-4 animate-spin text-muted-foreground shrink-0"
							aria-hidden="true"
						/>
					) : (
						<kbd className="hidden sm:inline-flex items-center rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
							ESC
						</kbd>
					)}
				</div>

				<div className="max-h-80 overflow-y-auto p-2 space-y-3">
					{isSearching ? (
						<>
							{fileEntries.length > 0 && (
								<div className="space-y-0.5">
									<div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
										Matching files
									</div>
									{fileEntries.map((entry) => {
										const idx = entries.indexOf(entry);
										const Icon = entry.icon;
										return (
											<button
												key={entry.id}
												type="button"
												onClick={entry.onSelect}
												onMouseEnter={() => setActiveIndex(idx)}
												className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
													idx === activeIndex
														? 'bg-secondary text-foreground'
														: 'text-foreground/85 hover:bg-secondary/60'
												}`}
											>
												<div className="flex items-center gap-2.5 min-w-0">
													<Icon
														className="size-4 shrink-0 text-muted-foreground"
														aria-hidden="true"
													/>
													<span className="truncate font-medium">
														{entry.label}
													</span>
												</div>
												{entry.hint && (
													<span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
														{entry.hint}
													</span>
												)}
											</button>
										);
									})}
								</div>
							)}

							{!searchQuery.isFetching && fileEntries.length === 0 && (
								<div className="px-3 py-5 text-center text-xs text-muted-foreground">
									No files matching &ldquo;{query.trim()}&rdquo;.
								</div>
							)}

							<div className="space-y-0.5 border-t border-border/70 pt-2">
								{actionEntries.map((entry) => {
									const idx = entries.indexOf(entry);
									const Icon = entry.icon;
									return (
										<button
											key={entry.id}
											type="button"
											onClick={entry.onSelect}
											onMouseEnter={() => setActiveIndex(idx)}
											className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
												idx === activeIndex
													? 'bg-secondary text-foreground'
													: 'text-foreground/85 hover:bg-secondary/60'
											}`}
										>
											<div className="flex items-center gap-2.5 min-w-0">
												<Icon
													className="size-4 shrink-0 text-muted-foreground"
													aria-hidden="true"
												/>
												<span className="truncate">{entry.label}</span>
											</div>
											<ArrowRight
												className="size-3.5 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
										</button>
									);
								})}
							</div>
						</>
					) : (
						<>
							<div className="space-y-0.5">
								<div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
									Quick actions
								</div>
								{actionEntries.map((entry) => {
									const idx = entries.indexOf(entry);
									const Icon = entry.icon;
									return (
										<button
											key={entry.id}
											type="button"
											onClick={entry.onSelect}
											onMouseEnter={() => setActiveIndex(idx)}
											className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
												idx === activeIndex
													? 'bg-secondary text-foreground'
													: 'text-foreground/85 hover:bg-secondary/60'
											}`}
										>
											<div className="flex items-center gap-2.5 min-w-0">
												<Icon
													className="size-4 shrink-0 text-muted-foreground"
													aria-hidden="true"
												/>
												<span className="truncate">{entry.label}</span>
											</div>
											{entry.hint && (
												<span className="shrink-0 text-xs text-muted-foreground">
													{entry.hint}
												</span>
											)}
										</button>
									);
								})}
							</div>

							<div className="space-y-0.5 border-t border-border/70 pt-2">
								<div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
									Go to
								</div>
								{navEntries.map((entry) => {
									const idx = entries.indexOf(entry);
									const Icon = entry.icon;
									return (
										<button
											key={entry.id}
											type="button"
											onClick={entry.onSelect}
											onMouseEnter={() => setActiveIndex(idx)}
											className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
												idx === activeIndex
													? 'bg-secondary text-foreground'
													: 'text-foreground/85 hover:bg-secondary/60'
											}`}
										>
											<div className="flex items-center gap-2.5 min-w-0">
												<Icon
													className="size-4 shrink-0 text-muted-foreground"
													aria-hidden="true"
												/>
												<span className="truncate">{entry.label}</span>
											</div>
											<ArrowRight
												className="size-3.5 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
										</button>
									);
								})}
							</div>
						</>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
