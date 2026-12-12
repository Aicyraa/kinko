import { useQueryClient } from '@tanstack/react-query';
import {
	Check,
	ChevronsUpDown,
	FolderOpen,
	FolderPlus,
	Home,
	LogOut,
	Menu,
	Moon,
	Plus,
	Search,
	Settings,
	SlidersHorizontal,
	Star,
	Sun,
	Trash2,
	Upload,
	X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from 'next-themes';
import {
	type ChangeEvent,
	type FormEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from 'react';
import { Link, NavLink, useLocation, useMatch } from 'react-router';
import { toast } from 'sonner';
import {
	type SessionPayload,
	useCreateTenant,
	useSetDefaultTenant,
	useSignOut,
	type WorkspaceTenant,
} from '../../hooks/use-auth';
import { useCreateFolder } from '../../hooks/use-files';
import { useUploadQueue } from '../../hooks/use-upload-queue';
import { ApiError, formatBytes, getStoredTenantId } from '../../lib/api';
import { UploadQueueDrawer } from '../files/upload-queue-drawer';
import { Button } from '../ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '../ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { CommandPalette } from './command-palette';

interface AppShellProps {
	session: SessionPayload;
	children: ReactNode;
}

const PRIMARY_NAV_ITEMS = [
	{ to: '/files', label: 'My Files', icon: FolderOpen },
	{ to: '/dashboard', label: 'Home', icon: Home },
	{ to: '/favorites', label: 'Favorites', icon: Star },
	{ to: '/trash', label: 'Trash', icon: Trash2 },
] as const;

function getRouteTitle(pathname: string): string {
	if (pathname.startsWith('/files')) return 'My Files';
	if (pathname.startsWith('/dashboard')) return 'Home';
	if (pathname.startsWith('/favorites')) return 'Favorites';
	if (pathname.startsWith('/search')) return 'Search';
	if (pathname.startsWith('/trash')) return 'Trash';
	if (pathname.startsWith('/settings')) return 'Settings';
	return 'Kinko';
}

export function getActiveTenant(
	session: SessionPayload,
): WorkspaceTenant | undefined {
	const storedId = getStoredTenantId();
	return (
		session.tenants.find((t) => t.id === storedId) ??
		session.tenants.find((t) => t.id === session.defaultTenantId) ??
		session.tenants[0]
	);
}

export function AppShell({ session, children }: AppShellProps) {
	const { resolvedTheme, setTheme } = useTheme();
	const location = useLocation();
	const folderMatch = useMatch('/files/:folderId');
	const currentFolderId = folderMatch?.params.folderId ?? null;

	const queryClient = useQueryClient();
	const signOut = useSignOut();
	const createTenant = useCreateTenant();
	const setDefaultTenant = useSetDefaultTenant();
	const { enqueueFiles } = useUploadQueue();

	const activeTenant = getActiveTenant(session);
	const createFolder = useCreateFolder(activeTenant?.id);

	const [mobileNavOpen, setMobileNavOpen] = useState(false);
	const [mounted, setMounted] = useState(false);
	const [paletteOpen, setPaletteOpen] = useState(false);
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [workspaceName, setWorkspaceName] = useState('');
	const [newFolderOpen, setNewFolderOpen] = useState(false);
	const [newFolderName, setNewFolderName] = useState('');

	useEffect(() => {
		setMounted(true);
	}, []);

	const isDark = mounted && resolvedTheme === 'dark';

	const workspaceInputId = useId();
	const folderInputId = useId();
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const usedBytes = activeTenant?.analytics?.storageUsedBytes ?? 0;
	const quotaBytes = activeTenant?.storageQuotaBytes ?? 1;
	const usagePct = Math.min(100, Math.round((usedBytes / quotaBytes) * 100));

	const initials = (session.user.name || session.user.email)
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? '')
		.join('');

	useEffect(() => {
		function onKeyDown(e: KeyboardEvent) {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				setPaletteOpen((prev) => !prev);
			}
		}
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);

	async function handleSwitchTenant(tenant: WorkspaceTenant) {
		try {
			await setDefaultTenant.mutateAsync(tenant.id);
			await queryClient.invalidateQueries({ queryKey: ['vault'] });
			toast.success(`Switched to "${tenant.name}"`);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Failed to switch workspace.',
			);
		}
	}

	async function handleCreateWorkspace(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!workspaceName.trim()) return;
		try {
			const { tenant } = await createTenant.mutateAsync({
				name: workspaceName.trim(),
			});
			await queryClient.invalidateQueries({ queryKey: ['vault'] });
			toast.success(`Created workspace "${tenant.name}"`);
			setWorkspaceName('');
			setCreateDialogOpen(false);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Could not create workspace.',
			);
		}
	}

	function handleUploadTrigger() {
		fileInputRef.current?.click();
	}

	function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
		const files = e.target.files ? Array.from(e.target.files) : [];
		if (files.length > 0 && activeTenant) {
			enqueueFiles(files, {
				tenantId: activeTenant.id,
				folderId: currentFolderId,
			});
		}
		e.target.value = '';
	}

	async function handleCreateFolder(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const trimmed = newFolderName.trim();
		if (!trimmed || !activeTenant) return;
		try {
			await createFolder.mutateAsync({
				name: trimmed,
				parentFolderId: currentFolderId,
			});
			toast.success(`Created folder "${trimmed}"`);
			setNewFolderName('');
			setNewFolderOpen(false);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Could not create folder.',
			);
		}
	}

	async function handleSignOut() {
		try {
			await signOut.mutateAsync();
			toast.success('Signed out');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Failed to sign out.',
			);
		}
	}

	const workspaceInitial = (activeTenant?.name?.[0] ?? 'K').toUpperCase();
	const routeTitle = getRouteTitle(location.pathname);

	const sidebarContent = (
		<div className="flex h-full flex-col justify-between p-3.5 gap-6">
			<div className="space-y-4">
				{/* Brand header */}
				<div className="flex items-center gap-2.5 px-1.5 pt-0.5">
					<div className="size-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-[var(--shadow-card)]">
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							aria-hidden="true"
						>
							<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
							<circle cx="12" cy="12" r="3.2" />
							<path d="M12 6v2.8M12 15.2V18M6 12h2.8M15.2 12H18" />
						</svg>
					</div>
					<span translate="no" className="font-medium tracking-[-0.015em] text-sm">
						Kinko
					</span>
				</div>

				{/* Workspace switcher */}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<button
							type="button"
							aria-label="Switch workspace"
							className="w-full flex items-center justify-between gap-2 rounded-lg border border-border/90 bg-card px-2.5 py-2 text-left shadow-[var(--shadow-card)] hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<div className="flex items-center gap-2.5 min-w-0">
								<span className="size-6 rounded-md bg-secondary border border-border flex items-center justify-center text-[11px] font-semibold shrink-0">
									{workspaceInitial}
								</span>
								<span className="text-xs font-medium truncate">
									{activeTenant?.name ?? 'Select Workspace'}
								</span>
							</div>
							<ChevronsUpDown
								className="size-3.5 shrink-0 text-muted-foreground"
								aria-hidden="true"
							/>
						</button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="start" className="w-56">
						<DropdownMenuLabel className="text-xs text-muted-foreground">
							Workspaces
						</DropdownMenuLabel>
						{session.tenants.map((tenant) => {
							const isSelected = tenant.id === activeTenant?.id;
							return (
								<DropdownMenuItem
									key={tenant.id}
									onClick={() => handleSwitchTenant(tenant)}
									className="flex items-center justify-between gap-2"
								>
									<span className="truncate">{tenant.name}</span>
									{isSelected && <Check className="size-3.5 shrink-0" />}
								</DropdownMenuItem>
							);
						})}
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={() => setCreateDialogOpen(true)}>
							<Plus className="size-4 mr-2" aria-hidden="true" />
							<span>New Workspace</span>
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>

				{/* Primary navigation */}
				<nav aria-label="Primary navigation" className="space-y-0.5">
					{PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
						<NavLink
							key={to}
							to={to}
							onClick={() => setMobileNavOpen(false)}
							className={({ isActive }) =>
								`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
									isActive
										? 'text-foreground'
										: 'text-muted-foreground hover:text-foreground hover:bg-accent/55'
								}`
							}
						>
							{({ isActive }) => (
								<>
									{isActive && (
										<motion.span
											layoutId="sidebar-nav-pill"
											transition={{
												type: 'spring',
												stiffness: 420,
												damping: 34,
											}}
											className="absolute inset-0 rounded-lg bg-card dark:bg-accent border border-border shadow-[var(--shadow-card)]"
										/>
									)}
									<Icon
										className="size-4 relative z-10 shrink-0"
										aria-hidden="true"
									/>
									<span className="relative z-10 flex-1">{label}</span>
									{isActive && (
										<span
											aria-hidden="true"
											className="relative z-10 size-1.5 rounded-full bg-foreground"
										/>
									)}
								</>
							)}
						</NavLink>
					))}
				</nav>
			</div>

			<div className="space-y-3">
				<NavLink
					to="/settings"
					onClick={() => setMobileNavOpen(false)}
					className={({ isActive }) =>
						`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
							isActive
								? 'text-foreground'
								: 'text-muted-foreground hover:text-foreground hover:bg-accent/55'
						}`
					}
				>
					{({ isActive }) => (
						<>
							{isActive && (
								<motion.span
									layoutId="sidebar-nav-pill"
									transition={{
										type: 'spring',
										stiffness: 420,
										damping: 34,
									}}
									className="absolute inset-0 rounded-lg bg-card dark:bg-accent border border-border/80 shadow-[var(--shadow-card)]"
								/>
							)}
							<Settings
								className="size-4 relative z-10 shrink-0"
								aria-hidden="true"
							/>
							<span className="relative z-10">Settings</span>
						</>
					)}
				</NavLink>

				{/* Compact storage meter */}
				<Link
					to="/dashboard"
					onClick={() => setMobileNavOpen(false)}
					className="block rounded-lg px-2.5 py-2 hover:bg-accent/50 transition-colors space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<div className="h-1.5 w-full rounded-full bg-accent overflow-hidden">
						<motion.div
							className="h-full rounded-full bg-primary"
							initial={{ width: 0 }}
							animate={{ width: `${Math.max(usagePct, usedBytes > 0 ? 2 : 0)}%` }}
							transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
						/>
					</div>
					<p className="text-[11px] font-mono tabular-nums text-muted-foreground">
						{formatBytes(usedBytes)} of {formatBytes(quotaBytes)}
					</p>
				</Link>
			</div>
		</div>
	);

	return (
		<div className="min-h-screen bg-background text-foreground flex">
			{/* Hidden file input for global + New -> Upload files */}
			<input
				ref={fileInputRef}
				type="file"
				multiple
				onChange={handleFileInputChange}
				className="hidden"
			/>

			{/* Desktop Slim Rail */}
			<aside className="hidden lg:block w-60 shrink-0 border-r border-border/80 bg-sidebar sticky top-0 h-screen">
				{sidebarContent}
			</aside>

			{/* Mobile Drawer */}
			<AnimatePresence>
				{mobileNavOpen && (
					<div className="fixed inset-0 z-50 lg:hidden flex">
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							onClick={() => setMobileNavOpen(false)}
							className="fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
						/>
						<motion.aside
							initial={{ x: -260 }}
							animate={{ x: 0 }}
							exit={{ x: -260 }}
							transition={{ type: 'spring', stiffness: 380, damping: 34 }}
							className="relative z-10 w-60 bg-sidebar border-r border-border h-full"
						>
							<button
								type="button"
								aria-label="Close navigation"
								onClick={() => setMobileNavOpen(false)}
								className="absolute top-3 right-3 p-1.5 rounded-md text-muted-foreground hover:text-foreground"
							>
								<X className="size-4" aria-hidden="true" />
							</button>
							{sidebarContent}
						</motion.aside>
					</div>
				)}
			</AnimatePresence>

			{/* Main Content */}
			<div className="flex-1 min-w-0 flex flex-col">
				<header className="h-14 border-b border-border bg-background/80 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
					{/* Left: Mobile menu + route context */}
					<div className="flex items-center gap-2.5 min-w-0 shrink-0">
						<button
							type="button"
							aria-label="Open navigation"
							onClick={() => setMobileNavOpen(true)}
							className="lg:hidden p-1.5 rounded-md hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<Menu className="size-5" aria-hidden="true" />
						</button>
						<span className="text-sm font-medium tracking-tight text-foreground truncate">
							{routeTitle}
						</span>
					</div>

					{/* Center: Global Search Trigger + Advanced Search link */}
					<div className="flex items-center gap-1.5 flex-1 max-w-md mx-auto">
						<button
							type="button"
							aria-label="Search files"
							onClick={() => setPaletteOpen(true)}
							className="w-full h-9 rounded-lg border border-border/90 bg-card px-3 flex items-center justify-between gap-2 text-sm text-muted-foreground shadow-[var(--shadow-card)] hover:border-foreground/25 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<span className="flex items-center gap-2 min-w-0">
								<Search className="size-3.5 shrink-0" aria-hidden="true" />
								<span className="truncate text-xs sm:text-sm">
									Search files…
								</span>
							</span>
							<kbd className="hidden sm:inline-flex items-center rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground shrink-0">
								⌘K
							</kbd>
						</button>

						<Link
							to="/search"
							aria-label="Advanced search"
							title="Advanced search"
							className="p-2 rounded-lg border border-border/90 bg-card text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
						>
							<SlidersHorizontal className="size-4" aria-hidden="true" />
						</Link>
					</div>

					{/* Right: + New, Theme Toggle, Account Menu */}
					<div className="flex items-center gap-2 shrink-0">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									size="sm"
									aria-label="New item"
									className="h-9 gap-1.5 px-3 font-medium"
								>
									<Plus className="size-4" aria-hidden="true" />
									<span className="hidden sm:inline">New</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-48">
								<DropdownMenuItem onClick={handleUploadTrigger}>
									<Upload className="size-4 mr-2" aria-hidden="true" />
									<span>Upload files</span>
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setNewFolderOpen(true)}>
									<FolderPlus className="size-4 mr-2" aria-hidden="true" />
									<span>New folder</span>
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>

						<button
							type="button"
							aria-label="Toggle theme"
							onClick={() => setTheme(isDark ? 'light' : 'dark')}
							className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							{isDark ? (
								<Sun className="size-4" aria-hidden="true" />
							) : (
								<Moon className="size-4" aria-hidden="true" />
							)}
						</button>

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<button
									type="button"
									aria-label="Account menu"
									className="size-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-semibold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									{initials || 'K'}
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-60">
								<DropdownMenuLabel className="font-normal">
									<div className="flex flex-col space-y-0.5">
										<span className="text-sm font-medium truncate">
											{session.user.name}
										</span>
										<span className="text-xs text-muted-foreground truncate font-mono">
											{session.user.email}
										</span>
									</div>
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem asChild>
									<Link to="/settings" className="flex items-center">
										<Settings className="size-4 mr-2" aria-hidden="true" />
										<span>Settings</span>
									</Link>
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									onClick={handleSignOut}
									disabled={signOut.isPending}
								>
									<LogOut className="size-4 mr-2" aria-hidden="true" />
									<span>Sign Out</span>
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</header>

				<main className="flex-1 min-w-0">{children}</main>
			</div>

			{/* Command Palette */}
			<CommandPalette
				open={paletteOpen}
				onOpenChange={setPaletteOpen}
				tenantId={activeTenant?.id}
				onUploadFiles={handleUploadTrigger}
				onNewFolder={() => setNewFolderOpen(true)}
			/>

			{/* Create Workspace Dialog */}
			<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Create Workspace</DialogTitle>
						<DialogDescription>
							Create a separate workspace with its own 1&nbsp;GB storage limit.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleCreateWorkspace} className="space-y-4">
						<div className="space-y-1.5">
							<Label htmlFor={workspaceInputId}>Workspace Name</Label>
							<Input
								id={workspaceInputId}
								name="workspaceName"
								autoComplete="off"
								placeholder="Design Studio"
								value={workspaceName}
								onChange={(e) => setWorkspaceName(e.target.value)}
								required
							/>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setCreateDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={createTenant.isPending}>
								{createTenant.isPending ? 'Creating…' : 'Create Workspace'}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{/* Global New Folder Dialog */}
			<Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>New Folder</DialogTitle>
						<DialogDescription>
							Create a folder in {currentFolderId ? 'the current directory' : 'My Files'}.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleCreateFolder} className="space-y-4">
						<div className="space-y-1.5">
							<Label htmlFor={folderInputId}>Folder Name</Label>
							<Input
								id={folderInputId}
								name="folderName"
								autoComplete="off"
								placeholder="Project Assets"
								value={newFolderName}
								onChange={(e) => setNewFolderName(e.target.value)}
								required
							/>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setNewFolderOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={createFolder.isPending}>
								{createFolder.isPending ? 'Creating…' : 'Create Folder'}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<UploadQueueDrawer />
		</div>
	);
}
