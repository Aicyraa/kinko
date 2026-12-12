import { Activity } from 'lucide-react';
import type { ActivityEntry } from '../../hooks/use-analytics';
import { formatActivityAction } from '../../lib/activity-labels';
import { formatDate } from '../../lib/api';

export function RecentActivityCard({ items }: { items: ActivityEntry[] }) {
	return (
		<section className="rounded-xl border border-border bg-card p-6 space-y-4 shadow-[var(--shadow-card)]">
			<div>
				<h2 className="text-sm font-medium tracking-tight">Recent Activity</h2>
				<p className="text-xs text-muted-foreground mt-0.5">
					Latest workspace events
				</p>
			</div>

			{items.length === 0 ? (
				<p className="text-sm text-muted-foreground py-6 text-center">
					No recent activity recorded.
				</p>
			) : (
				<ul className="divide-y divide-border">
					{items.map((event) => (
						<li
							key={event.id}
							className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
						>
							<div className="flex items-start gap-2.5 min-w-0">
								<Activity
									className="size-3.5 text-muted-foreground shrink-0 mt-1"
									aria-hidden="true"
								/>
								<div className="min-w-0">
									<p className="text-xs font-medium text-foreground">
										{formatActivityAction(event.action)}
									</p>
									{event.targetName && (
										<p className="text-xs text-muted-foreground truncate font-mono">
											{event.targetName}
										</p>
									)}
								</div>
							</div>
							<span className="text-[11px] font-mono text-muted-foreground shrink-0">
								{formatDate(event.createdAt)}
							</span>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
