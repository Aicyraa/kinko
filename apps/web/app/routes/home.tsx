import { Navigate } from 'react-router';
import { AuthForm } from '../components/auth/auth-form';
import { AuthShell } from '../components/auth/auth-shell';
import { OrbitalLoader } from '../components/ui/orbital-loader';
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
			<main className="min-h-screen bg-background flex items-center justify-center p-6">
				<OrbitalLoader label="Restoring session…" />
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
