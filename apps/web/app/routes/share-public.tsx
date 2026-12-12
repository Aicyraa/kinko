import { useQuery } from '@tanstack/react-query';
import {
	AlertTriangle,
	Download,
	FileArchive,
	FileAudio,
	FileCode2,
	FileImage,
	FileText,
	FileVideo,
	Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { OrbitalLoader } from '../components/ui/orbital-loader';
import { ParticleCanvas } from '../components/ui/particle-canvas';
import {
	ApiError,
	api,
	formatBytes,
	formatDate,
	parseApiResponse,
} from '../lib/api';
import type { Route } from './+types/share-public';

export function meta(_: Route.MetaArgs) {
	return [{ title: 'Shared File — Kinko' }];
}

interface PublicShareMetadata {
	share: {
		id: string;
		requiresPassword: boolean;
		expiresAt: string | null;
		downloadCount: number;
	};
	file: {
		id: string;
		name: string;
		mimeType: string;
		sizeBytes: number;
		updatedAt: string;
	};
}

function getFileExtension(fileName: string): string {
	const parts = fileName.split('.');
	if (parts.length < 2) return 'FILE';
	return (parts.pop() || 'FILE').toUpperCase().slice(0, 6);
}

function getFileTypeIcon(mimeType: string) {
	if (mimeType.startsWith('image/')) return FileImage;
	if (mimeType.startsWith('audio/')) return FileAudio;
	if (mimeType.startsWith('video/')) return FileVideo;
	if (
		mimeType.includes('zip') ||
		mimeType.includes('tar') ||
		mimeType.includes('gzip') ||
		mimeType.includes('archive')
	) {
		return FileArchive;
	}
	if (
		mimeType.includes('javascript') ||
		mimeType.includes('typescript') ||
		mimeType.includes('json') ||
		mimeType.startsWith('text/x-')
	) {
		return FileCode2;
	}
	return FileText;
}

export default function PublicSharePage() {
	const { token = '' } = useParams();
	const [password, setPassword] = useState('');
	const [unlockError, setUnlockError] = useState<string | null>(null);
	const [downloading, setDownloading] = useState(false);
	const passwordId = useId();

	const metaQuery = useQuery({
		queryKey: ['public-share', token],
		enabled: Boolean(token),
		retry: false,
		queryFn: async (): Promise<PublicShareMetadata> => {
			const res = await api.api.v1.shares.public[':token'].$get({
				param: { token },
			});
			return parseApiResponse<PublicShareMetadata>(res);
		},
	});

	async function handleDownload(e?: FormEvent<HTMLFormElement>) {
		e?.preventDefault();
		if (!token) return;
		setUnlockError(null);
		setDownloading(true);
		try {
			const res = await api.api.v1.shares.public[':token'].access.$post({
				param: { token },
				json: {
					disposition: 'attachment',
					...(password ? { password } : {}),
				},
			});
			const payload = await parseApiResponse<{
				downloadUrl: string;
				file: { name: string };
			}>(res);

			const link = document.createElement('a');
			link.href = payload.downloadUrl;
			link.download = payload.file.name;
			link.rel = 'noopener noreferrer';
			document.body.appendChild(link);
			link.click();
			link.remove();

			toast.success(`Downloading "${payload.file.name}"`);
			void metaQuery.refetch();
		} catch (err) {
			const msg =
				err instanceof ApiError ? err.message : 'Unable to access shared file.';
			setUnlockError(msg);
		} finally {
			setDownloading(false);
		}
	}

	const FileIcon = metaQuery.data
		? getFileTypeIcon(metaQuery.data.file.mimeType)
		: FileText;
	const extension = metaQuery.data
		? getFileExtension(metaQuery.data.file.name)
		: 'FILE';

	return (
		<div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 relative overflow-x-hidden">
			<ParticleCanvas />
			<motion.div
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
				className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card/85 backdrop-blur-md p-7 sm:p-8 shadow-[var(--shadow-elevated)] space-y-6"
			>
				<div className="flex items-center justify-between">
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
						<span translate="no" className="font-semibold tracking-tight">
							Kinko
						</span>
					</Link>
					<Badge
						variant="secondary"
						className="text-[11px] font-medium text-muted-foreground"
					>
						Shared file
					</Badge>
				</div>

				{metaQuery.isLoading ? (
					<div className="py-12 flex items-center justify-center">
						<OrbitalLoader label="Checking shared link…" />
					</div>
				) : metaQuery.isError ? (
					<div className="py-6 text-center space-y-3">
						<div className="size-12 rounded-xl bg-secondary border border-border flex items-center justify-center mx-auto">
							<AlertTriangle
								className="size-5 text-muted-foreground"
								aria-hidden="true"
							/>
						</div>
						<h1 className="text-lg font-semibold tracking-tight">
							Link unavailable
						</h1>
						<p className="text-sm text-muted-foreground">
							{metaQuery.error instanceof ApiError
								? metaQuery.error.message
								: 'This link may have expired or been removed.'}
						</p>
					</div>
				) : metaQuery.data ? (
					<div className="space-y-6">
						<div className="rounded-xl border border-border bg-secondary/45 px-5 py-6 text-center space-y-3">
							<div className="mx-auto size-14 rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] flex items-center justify-center relative">
								<FileIcon
									className="size-6 text-foreground"
									aria-hidden="true"
								/>
							</div>
							<div className="flex items-center justify-center">
								<span className="inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-muted-foreground">
									{extension}
								</span>
							</div>
							<div className="space-y-1 min-w-0">
								<h1 className="text-base font-semibold tracking-tight break-words">
									{metaQuery.data.file.name}
								</h1>
								<p className="text-xs font-mono text-muted-foreground tabular-nums">
									{formatBytes(metaQuery.data.file.sizeBytes)} · Updated{' '}
									{formatDate(metaQuery.data.file.updatedAt)}
								</p>
								{metaQuery.data.share.expiresAt && (
									<p className="text-[11px] font-mono text-muted-foreground">
										Expires {formatDate(metaQuery.data.share.expiresAt)}
									</p>
								)}
							</div>
						</div>

						{metaQuery.data.share.requiresPassword ? (
							<form onSubmit={handleDownload} className="space-y-4">
								<div className="space-y-1.5">
									<Label
										htmlFor={passwordId}
										className="flex items-center gap-1.5 text-xs"
									>
										<Lock className="size-3.5" aria-hidden="true" />
										<span>Password Required</span>
									</Label>
									<Input
										id={passwordId}
										type="password"
										autoComplete="current-password"
										placeholder="Enter share password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										required
									/>
									{unlockError && (
										<p role="alert" className="text-xs text-destructive">
											{unlockError}
										</p>
									)}
								</div>

								<Button
									type="submit"
									className="w-full h-10"
									disabled={downloading || !password}
								>
									<Download className="size-4" aria-hidden="true" />
									<span>
										{downloading ? 'Verifying…' : 'Unlock & Download'}
									</span>
								</Button>
							</form>
						) : (
							<div className="space-y-3">
								{unlockError && (
									<p role="alert" className="text-xs text-destructive">
										{unlockError}
									</p>
								)}
								<Button
									type="button"
									className="w-full h-10"
									disabled={downloading}
									onClick={() => void handleDownload()}
								>
									<Download className="size-4" aria-hidden="true" />
									<span>
										{downloading ? 'Preparing Download…' : 'Download File'}
									</span>
								</Button>
							</div>
						)}
					</div>
				) : null}
			</motion.div>
		</div>
	);
}
