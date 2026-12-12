const ACTIVITY_LABEL_MAP: Record<string, string> = {
	FILE_UPLOADED: 'Uploaded file',
	FILE_DOWNLOADED: 'Downloaded file',
	FILE_DELETED: 'Moved file to trash',
	FILE_RESTORED: 'Restored file',
	FILE_PURGED: 'Permanently deleted file',
	FILE_RENAMED: 'Renamed file',
	FILE_MOVED: 'Moved file',
	FILE_SHARED: 'Shared file',
	FILE_SHARE_REVOKED: 'Revoked share link',
	FILE_PERMISSION_UPDATED: 'Updated permissions',
	FILE_VERSION_CREATED: 'Uploaded new version',
	FILE_VERSION_RESTORED: 'Restored version',
	FOLDER_CREATED: 'Created folder',
	FOLDER_DELETED: 'Moved folder to trash',
	FOLDER_RESTORED: 'Restored folder',
	FOLDER_RENAMED: 'Renamed folder',
	FOLDER_MOVED: 'Moved folder',
};

export function formatActivityAction(action: string): string {
	const mapped = ACTIVITY_LABEL_MAP[action];
	if (mapped) return mapped;
	return action
		.toLowerCase()
		.split('_')
		.filter(Boolean)
		.map((word, idx) =>
			idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
		)
		.join(' ');
}
