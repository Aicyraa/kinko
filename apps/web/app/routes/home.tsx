import { Navigate } from 'react-router';
import { AuthForm } from '../components/auth/auth-form';
import { AuthShell } from '../components/auth/auth-shell';
import { useSession } from '../hooks/use-auth';
import type { Route } from './+types/home';

export function meta(_: Route.MetaArgs) {
	return [
		{ title: 'Kinko' },
		{
			name: 'description',
			content: 'Fast, private cloud file storage.',
		},
	];
}

export default function Home() {
	const { data: session, isLoading } = useSession();

	if (isLoading) {
		return (
			<main className="min-h-screen bg-background kinko-canvas-dots flex items-center justify-center p-6">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<div className="size-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
					<span>Restoring session…</span>
				</div>
			</main>
		);
	}

	if (session) {
		return <Navigate to="/files" replace />;
	}

	return (
		<AuthShell>
			<AuthForm mode="signin" />
		</AuthShell>
	);
}
