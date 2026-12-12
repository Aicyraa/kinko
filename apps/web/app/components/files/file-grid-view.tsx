import {
	Download,
	Eye,
	Folder,
	FolderArchive,
	FolderInput,
	History,
	MoreVertical,
	Pencil,
	Share2,
	Star,
	Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import {
	type FileItem,
	type FolderItem,
	formatBytes,
	formatDate,
} from '../../lib/api';
import { Checkbox } from '../ui/checkbox';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import type { VaultTarget } from './file-dialogs';
import { FileTypeIcon, getFileKindLabel } from './file-icon';

interface FileGridViewProps {
	folders: FolderItem[];
	files: FileItem[];
	selectedKeys: Set<string>;
	favoriteFileIds: Set<string>;
	favoriteFolderIds: Set<string>;
	onToggleSelect: (key: string) => void;
	onToggleFavorite: (
		targetType: 'FILE' | 'FOLDER',
		targetId: string,
		isFavorite: boolean,
	) => void;
	onRename: (target: VaultTarget) => void;
	onMove: (target: VaultTarget) => void;
	onDelete: (target: VaultTarget) => void;
	onDownload: (fileId: string) => void;
	onDownloadFolderZip: (folder: FolderItem) => void;
	onShare: (file: FileItem) => void;
	onVersions: (file: FileItem) => void;
	onPreview: (file: FileItem) => void;
}

function getFileExtension(fileName: string): string {
	const parts = fileName.split('.');
	if (parts.length < 2) return 'FILE';
	return (parts.pop() || 'FILE').toUpperCase().slice(0, 6);
}

export function FileGridView({
	folders,
	files,
	selectedKeys,
	favoriteFileIds,
	favoriteFolderIds,
	onToggleSelect,
	onToggleFavorite,
	onRename,
	onMove,
	onDelete,
	onDownload,
	onDownloadFolderZip,
	onShare,
	onVersions,
	onPreview,
}: FileGridViewProps) {
	return (
		<div className="space-y-8">
			{folders.length > 0 && (
				<section aria-label="Folders" className="space-y-3">
					<h2 className="text-[11px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
						Folders ({folders.length})
					</h2>
					<div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
						{folders.map((folder, idx) => {
							const selKey = `folder:${folder.id}`;
							const isSelected = selectedKeys.has(selKey);
							const isFavorite = favoriteFolderIds.has(folder.id);
							const target: VaultTarget = {
								kind: 'folder',
								id: folder.id,
								name: folder.name,
								parentFolderId: folder.parentFolderId,
							};

							return (
								<motion.article
									key={folder.id}
									initial={{ opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{
										duration: 0.22,
										delay: Math.min(idx * 0.025, 0.2),
									}}
									className={`group rounded-xl border bg-card p-3.5 shadow-[var(--shadow-card)] transition-all duration-200 ${
										isSelected
											? 'border-foreground/60 ring-2 ring-ring/20'
											: 'border-border hover:border-foreground/25'
									}`}
								>
									<div className="flex items-start justify-between gap-2">
										<Link
											to={`/files/${folder.id}`}
											className="flex items-center gap-3 min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
										>
											<div className="size-9 rounded-lg bg-secondary/70 border border-border flex items-center justify-center shrink-0 text-foreground/80 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
												<Folder className="size-4" aria-hidden="true" />
											</div>
											<div className="min-w-0">
												<div className="text-sm font-medium tracking-[-0.01em] truncate">
													{folder.name}
												</div>
												<div className="text-[11px] font-mono text-muted-foreground">
													{formatDate(folder.updatedAt)}
												</div>
											</div>
										</Link>

										<div
											className={`flex items-center gap-1 shrink-0 transition-opacity duration-150 ${
												isSelected || isFavorite
													? 'opacity-100'
													: 'opacity-55 group-hover:opacity-100 group-focus-within:opacity-100'
											}`}
										>
											<motion.button
												type="button"
												whileTap={{ scale: 0.85 }}
												aria-label={
													isFavorite
														? `Remove ${folder.name} from favorites`
														: `Favorite ${folder.name}`
												}
												onClick={() =>
													onToggleFavorite('FOLDER', folder.id, isFavorite)
												}
												className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
											>
												<Star
													className={`size-3.5 ${isFavorite ? 'fill-current text-foreground' : ''}`}
													aria-hidden="true"
												/>
											</motion.button>
											<Checkbox
												aria-label={`Select ${folder.name}`}
												checked={isSelected}
												onCheckedChange={() => onToggleSelect(selKey)}
											/>
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${folder.name}`}
														className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
													>
														<MoreVertical
															className="size-4"
															aria-hidden="true"
														/>
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onClick={() => onDownloadFolderZip(folder)}
													>
														<FolderArchive
															className="size-4 mr-2"
															aria-hidden="true"
														/>
														Download as ZIP
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onRename(target)}>
														<Pencil className="size-4 mr-2" aria-hidden="true" />
														Rename
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onMove(target)}>
														<FolderInput
															className="size-4 mr-2"
															aria-hidden="true"
														/>
														Move
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														onClick={() => onDelete(target)}
														className="text-destructive focus:text-destructive"
													>
														<Trash2 className="size-4 mr-2" aria-hidden="true" />
														Move to Trash
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</div>
									</div>
								</motion.article>
							);
						})}
					</div>
				</section>
			)}

			{files.length > 0 && (
				<section aria-label="Files" className="space-y-3">
					<h2 className="text-[11px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
						Files ({files.length})
					</h2>
					<div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
						{files.map((file, idx) => {
							const selKey = `file:${file.id}`;
							const isSelected = selectedKeys.has(selKey);
							const isFavorite = favoriteFileIds.has(file.id);
							const ext = getFileExtension(file.name);
							const target: VaultTarget = {
								kind: 'file',
								id: file.id,
								name: file.name,
								folderId: file.folderId,
							};

							return (
								<motion.article
									key={file.id}
									initial={{ opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{
										duration: 0.22,
										delay: Math.min(idx * 0.025, 0.2),
									}}
									className={`group rounded-xl border bg-card overflow-hidden flex flex-col shadow-[var(--shadow-card)] transition-all duration-200 ${
										isSelected
											? 'border-foreground/60 ring-2 ring-ring/20'
											: 'border-border hover:border-foreground/25'
									}`}
								>
									{/* 16:10 visual preview stage */}
									<div className="aspect-[16/10] bg-secondary/45 kinko-canvas-dots border-b border-border relative flex items-center justify-center overflow-hidden">
										<FileTypeIcon
											mimeType={file.mimeType}
											fileName={file.name}
											className="size-8 text-foreground/70 group-hover:scale-105 group-hover:text-foreground transition-all duration-200"
										/>

										<span className="absolute bottom-2.5 left-2.5 inline-flex items-center rounded border border-border bg-card/85 backdrop-blur-xs px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] uppercase text-muted-foreground">
											{ext}
										</span>

										<div
											className={`absolute top-2.5 left-2.5 transition-opacity duration-150 ${
												isSelected
													? 'opacity-100'
													: 'opacity-60 group-hover:opacity-100 group-focus-within:opacity-100'
											}`}
										>
											<Checkbox
												aria-label={`Select ${file.name}`}
												checked={isSelected}
												onCheckedChange={() => onToggleSelect(selKey)}
											/>
										</div>

										<div
											className={`absolute top-2 right-2 flex items-center gap-0.5 transition-opacity duration-150 ${
												isFavorite
													? 'opacity-100'
													: 'opacity-60 group-hover:opacity-100 group-focus-within:opacity-100'
											}`}
										>
											<motion.button
												type="button"
												whileTap={{ scale: 0.85 }}
												aria-label={
													isFavorite
														? `Remove ${file.name} from favorites`
														: `Favorite ${file.name}`
												}
												onClick={() =>
													onToggleFavorite('FILE', file.id, isFavorite)
												}
												className="p-1.5 rounded-md bg-card/75 backdrop-blur-xs text-muted-foreground hover:text-foreground hover:bg-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
											>
												<Star
													className={`size-3.5 ${isFavorite ? 'fill-current text-foreground' : ''}`}
													aria-hidden="true"
												/>
											</motion.button>
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${file.name}`}
														className="p-1.5 rounded-md bg-card/75 backdrop-blur-xs text-muted-foreground hover:text-foreground hover:bg-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
													>
														<MoreVertical
															className="size-3.5"
															aria-hidden="true"
														/>
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem onClick={() => onPreview(file)}>
														<Eye className="size-4 mr-2" aria-hidden="true" />
														Preview
													</DropdownMenuItem>
													<DropdownMenuItem
														onClick={() => onDownload(file.id)}
													>
														<Download
															className="size-4 mr-2"
															aria-hidden="true"
														/>
														Download
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onShare(file)}>
														<Share2 className="size-4 mr-2" aria-hidden="true" />
														Share &amp; Access
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onVersions(file)}>
														<History className="size-4 mr-2" aria-hidden="true" />
														Version History
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onRename(target)}>
														<Pencil className="size-4 mr-2" aria-hidden="true" />
														Rename
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => onMove(target)}>
														<FolderInput
															className="size-4 mr-2"
															aria-hidden="true"
														/>
														Move
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														onClick={() => onDelete(target)}
														className="text-destructive focus:text-destructive"
													>
														<Trash2 className="size-4 mr-2" aria-hidden="true" />
														Move to Trash
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</div>
									</div>

									{/* 2-line footer */}
									<div className="px-3.5 py-3 space-y-1 min-w-0">
										<button
											type="button"
											onClick={() => onPreview(file)}
											title={file.name}
											className="w-full text-left text-sm font-medium tracking-[-0.01em] truncate hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
										>
											{file.name}
										</button>
										<div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground tabular-nums">
											<span>
												{getFileKindLabel(file.mimeType, file.name)}
												{file.currentVersion > 1
													? ` · v${file.currentVersion}`
													: ''}
											</span>
											<span>{formatBytes(file.sizeBytes)}</span>
										</div>
									</div>
								</motion.article>
							);
						})}
					</div>
				</section>
			)}
		</div>
	);
}
