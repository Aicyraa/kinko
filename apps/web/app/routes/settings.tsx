import { useQueryClient } from '@tanstack/react-query';
import {
	Activity,
	Check,
	ChevronLeft,
	ChevronRight,
	Folder,
	Plus,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useId, useState } from 'react';
import { toast } from 'sonner';
import { getActiveTenant } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '../components/ui/select';
import {
	type ActivityActionFilter,
	useAuditActivities,
} from '../hooks/use-advanced';
import {
	AUTH_QUERY_KEY,
	useCreateTenant,
	useSession,
	useSetDefaultTenant,
} from '../hooks/use-auth';
import { formatActivityAction } from '../lib/activity-labels';
import {
	ApiError,
	api,
	formatBytes,
	formatDate,
	parseApiResponse,
} from '../lib/api';
import type { Route } from './+types/settings';

export function meta(_: Route.MetaArgs) {
	return [{ title: 'Settings — Kinko' }];
}

type SettingsTab = 'general' | 'workspaces' | 'activity' | 'account';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
	{ id: 'general', label: 'General' },
	{ id: 'workspaces', label: 'Workspaces' },
	{ id: 'activity', label: 'Activity' },
	{ id: 'account', label: 'Account' },
];

const AUDIT_FILTER_ACTIONS: Exclude<ActivityActionFilter, 'ALL'>[] = [
	'FILE_UPLOADED',
	'FILE_DOWNLOADED',
	'FILE_SHARED',
	'FILE_SHARE_REVOKED',
	'FILE_PERMISSION_UPDATED',
	'FILE_VERSION_CREATED',
	'FILE_DELETED',
	'FILE_RESTORED',
];

export default function SettingsPage() {
	const { data: session } = useSession();
	const queryClient = useQueryClient();
	const createTenant = useCreateTenant();
	const setDefaultTenant = useSetDefaultTenant();

	const [activeTab, setActiveTab] = useState<SettingsTab>('general');
	const [createOpen, setCreateOpen] = useState(false);
	const [newName, setNewName] = useState('');
	const [renameValue, setRenameValue] = useState('');
	const [renaming, setRenaming] = useState(false);
	const [auditAction, setAuditAction] = useState<ActivityActionFilter>('ALL');
	const [auditPage, setAuditPage] = useState(1);

	const newNameId = useId();
	const renameId = useId();

	const activeTenant = session ? getActiveTenant(session) : undefined;
	const auditQuery = useAuditActivities(activeTenant?.id, {
		page: auditPage,
		limit: 10,
		action: auditAction,
	});

	if (!session) return null;

	async function handleCreate(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!newName.trim()) return;
		try {
			const { tenant } = await createTenant.mutateAsync({
				name: newName.trim(),
			});
			await queryClient.invalidateQueries({ queryKey: ['vault'] });
			toast.success(`Created workspace "${tenant.name}"`);
			setNewName('');
			setCreateOpen(false);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Failed to create workspace.',
			);
		}
	}

	async function handleRenameActive(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!activeTenant || !renameValue.trim()) return;
		setRenaming(true);
		try {
			const res = await api.api.v1.tenants[':tenantId'].$patch({
				param: { tenantId: activeTenant.id },
				json: { name: renameValue.trim() },
			});
			await parseApiResponse(res);
			await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
			toast.success('Workspace renamed');
			setRenameValue('');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Failed to rename workspace.',
			);
		} finally {
			setRenaming(false);
		}
	}

	async function handleSwitch(tenantId: string, name: string) {
		try {
			await setDefaultTenant.mutateAsync(tenantId);
			await queryClient.invalidateQueries({ queryKey: ['vault'] });
			toast.success(`Switched active workspace to "${name}"`);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Could not switch workspace.',
			);
		}
	}

	return (
		<div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
			<motion.div
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.22 }}
				className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
			>
				<h1 className="text-2xl font-medium tracking-[-0.025em]">Settings</h1>

				<Dialog open={createOpen} onOpenChange={setCreateOpen}>
					<DialogTrigger asChild>
						<Button size="sm">
							<Plus className="size-4" aria-hidden="true" />
							<span>New Workspace</span>
						</Button>
					</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Create Workspace</DialogTitle>
							<DialogDescription>
								Create a separate workspace with its own 1&nbsp;GB storage
								limit.
							</DialogDescription>
						</DialogHeader>
						<form onSubmit={handleCreate} className="space-y-4">
							<div className="space-y-1.5">
								<Label htmlFor={newNameId}>Workspace Name</Label>
								<Input
									id={newNameId}
									value={newName}
									onChange={(e) => setNewName(e.target.value)}
									placeholder="Design Studio"
									required
								/>
							</div>
							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setCreateOpen(false)}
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
			</motion.div>

			{/* Tab navigation */}
			<div
				role="tablist"
				aria-label="Settings sections"
				className="inline-flex flex-wrap items-center rounded-lg bg-secondary p-1 border border-border"
			>
				{SETTINGS_TABS.map((tab) => {
					const isSelected = activeTab === tab.id;
					return (
						<button
							key={tab.id}
							type="button"
							role="tab"
							aria-selected={isSelected}
							onClick={() => setActiveTab(tab.id)}
							className="relative px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							{isSelected && (
								<motion.span
									layoutId="settings-tab-pill"
									transition={{ type: 'spring', stiffness: 420, damping: 32 }}
									className="absolute inset-0 rounded-md bg-card shadow-[var(--shadow-card)] border border-border"
								/>
							)}
							<span
								className={`relative z-10 ${
									isSelected ? 'text-foreground' : 'text-muted-foreground'
								}`}
							>
								{tab.label}
							</span>
						</button>
					);
				})}
			</div>

			{activeTab === 'general' && activeTenant && (
				<section className="rounded-xl border border-border bg-card p-6 space-y-4 shadow-[var(--shadow-card)]">
					<div>
						<h2 className="text-base font-medium tracking-tight">
							Active Workspace
						</h2>
						<p className="text-xs text-muted-foreground mt-0.5">
							Currently selected:{' '}
							<span className="font-medium text-foreground">
								{activeTenant.name}
							</span>
						</p>
					</div>
					<form
						onSubmit={handleRenameActive}
						className="flex flex-col sm:flex-row gap-3 max-w-md"
					>
						<div className="flex-1 space-y-1.5">
							<Label htmlFor={renameId} className="sr-only">
								Rename Workspace
							</Label>
							<Input
								id={renameId}
								value={renameValue}
								onChange={(e) => setRenameValue(e.target.value)}
								placeholder={activeTenant.name}
							/>
						</div>
						<Button
							type="submit"
							variant="outline"
							disabled={renaming || !renameValue.trim()}
						>
							{renaming ? 'Saving…' : 'Rename'}
						</Button>
					</form>
				</section>
			)}

			{activeTab === 'workspaces' && (
				<section className="space-y-4">
					<h2 className="text-base font-medium tracking-tight">
						All Workspaces
					</h2>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{session.tenants.map((tenant) => {
							const isActive = tenant.id === activeTenant?.id;
							const used = tenant.analytics?.storageUsedBytes ?? 0;

							return (
								<article
									key={tenant.id}
									className={`rounded-xl border bg-card p-5 flex flex-col justify-between gap-4 shadow-[var(--shadow-card)] transition-colors ${
										isActive ? 'border-foreground/50' : 'border-border'
									}`}
								>
									<div className="space-y-3">
										<div className="flex items-start justify-between gap-2">
											<Folder
												className="size-4 text-muted-foreground"
												aria-hidden="true"
											/>
											<div className="flex items-center gap-1.5">
												<Badge
													variant="secondary"
													className="font-mono text-[10px]"
												>
													{tenant.role}
												</Badge>
												{isActive && (
													<Badge className="font-mono text-[10px]">
														Active
													</Badge>
												)}
											</div>
										</div>

										<div>
											<h3 className="font-medium tracking-tight truncate">
												{tenant.name}
											</h3>
											<p className="text-xs text-muted-foreground font-mono mt-1 tabular-nums">
												{formatBytes(used)} /{' '}
												{formatBytes(tenant.storageQuotaBytes)}
											</p>
										</div>
									</div>

									<div className="pt-3 border-t border-border flex items-center justify-end gap-2">
										{isActive ? (
											<span className="inline-flex items-center gap-1 text-xs font-medium">
												<Check className="size-3.5" aria-hidden="true" />
												Default
											</span>
										) : (
											<Button
												variant="outline"
												size="xs"
												disabled={setDefaultTenant.isPending}
												onClick={() => handleSwitch(tenant.id, tenant.name)}
											>
												Set Active
											</Button>
										)}
									</div>
								</article>
							);
						})}
					</div>
				</section>
			)}

			{activeTab === 'activity' && activeTenant && (
				<section className="rounded-xl border border-border bg-card p-6 space-y-4 shadow-[var(--shadow-card)]">
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
						<div>
							<h2 className="text-base font-medium tracking-tight flex items-center gap-2">
								<Activity className="size-4" aria-hidden="true" />
								<span>Workspace Activity</span>
							</h2>
							<p className="text-xs text-muted-foreground mt-0.5">
								Recent uploads, downloads, shares, and changes in{' '}
								{activeTenant.name}.
							</p>
						</div>

						<Select
							value={auditAction}
							onValueChange={(val) => {
								setAuditAction(val as ActivityActionFilter);
								setAuditPage(1);
							}}
						>
							<SelectTrigger
								aria-label="Filter activity by action"
								className="w-52 h-8 text-xs"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="ALL">All Actions</SelectItem>
								{AUDIT_FILTER_ACTIONS.map((act) => (
									<SelectItem key={act} value={act}>
										{formatActivityAction(act)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						{auditQuery.isLoading ? (
							<div className="text-xs text-muted-foreground py-6 text-center">
								Loading activity…
							</div>
						) : (auditQuery.data?.items.length ?? 0) === 0 ? (
							<div className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-lg">
								No activity matches this filter.
							</div>
						) : (
							auditQuery.data?.items.map((item) => (
								<div
									key={item.id}
									className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-secondary/25 px-3.5 py-2.5 text-xs"
								>
									<div className="flex items-center gap-2.5 min-w-0">
										<Badge
											variant="secondary"
											className="text-[11px] font-medium shrink-0"
										>
											{formatActivityAction(item.action)}
										</Badge>
										<span className="font-medium truncate">
											{item.targetName ?? item.targetType}
										</span>
									</div>
									<div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground shrink-0">
										<span>
											{item.actorName || item.actorEmail || 'Public link'}
										</span>
										<span>{formatDate(item.createdAt)}</span>
									</div>
								</div>
							))
						)}
					</div>

					{auditQuery.data && auditQuery.data.pagination.totalPages > 1 && (
						<div className="flex items-center justify-between pt-2 border-t border-border text-xs">
							<span className="font-mono text-muted-foreground">
								Page {auditQuery.data.pagination.page} of{' '}
								{auditQuery.data.pagination.totalPages}
							</span>
							<div className="flex items-center gap-1.5">
								<Button
									type="button"
									variant="outline"
									size="xs"
									disabled={auditPage <= 1}
									onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
								>
									<ChevronLeft className="size-3.5" aria-hidden="true" />
									<span>Previous</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									size="xs"
									disabled={auditPage >= auditQuery.data.pagination.totalPages}
									onClick={() => setAuditPage((p) => p + 1)}
								>
									<span>Next</span>
									<ChevronRight className="size-3.5" aria-hidden="true" />
								</Button>
							</div>
						</div>
					)}
				</section>
			)}

			{activeTab === 'account' && (
				<section className="rounded-xl border border-border bg-card p-6 space-y-4 shadow-[var(--shadow-card)]">
					<div>
						<h2 className="text-base font-medium tracking-tight">Account</h2>
						<p className="text-xs text-muted-foreground mt-0.5">
							Your signed-in profile details.
						</p>
					</div>
					<dl className="grid gap-4 sm:grid-cols-2 max-w-lg text-sm">
						<div>
							<dt className="text-xs text-muted-foreground">Full Name</dt>
							<dd className="font-medium mt-0.5">{session.user.name}</dd>
						</div>
						<div>
							<dt className="text-xs text-muted-foreground">Email Address</dt>
							<dd className="font-mono text-xs mt-1">{session.user.email}</dd>
						</div>
					</dl>
				</section>
			)}
		</div>
	);
}
