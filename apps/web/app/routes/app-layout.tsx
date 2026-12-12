import { Navigate, Outlet } from 'react-router';
import { AppShell } from '../components/layout/app-shell';
import { OrbitalLoader } from '../components/ui/orbital-loader';
import { useSession } from '../hooks/use-auth';
import { UploadQueueProvider } from '../hooks/use-upload-queue';

export default function AppLayout() {
	const { data: session, isLoading } = useSession();

	if (isLoading) {
		return (
			<main className="min-h-screen bg-background flex items-center justify-center p-6">
				<OrbitalLoader label="Restoring session…" />
			</main>
		);
	}

	if (!session) {
		return <Navigate to="/signin" replace />;
	}

	return (
		<UploadQueueProvider>
			<AppShell session={session}>
				<Outlet />
			</AppShell>
		</UploadQueueProvider>
	);
}
